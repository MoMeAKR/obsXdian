import hub_surgeon 
import traceback 
import base64
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import json
from pathlib import Path
import hub_utils
import hub_engine
import hub_builder 
import momeutils

app = Flask(__name__, static_folder="static", static_url_path="")
CORS(app)

BASE_DIR = Path(__file__).resolve().parent
VAULT_PATH = BASE_DIR / "vault"
VAULT_PATH.mkdir(parents=True, exist_ok=True)


@app.route("/")
def root():
    # Serve index.html from the static folder
    return send_from_directory(app.static_folder, "index.html")



@app.route('/vault/<path:filename>')
def serve_vault_file(filename):
    # Serve files only from VAULT_PATH
    return send_from_directory(VAULT_PATH, filename)


def get_canvas_path(name: str) -> Path:
    # Ensure .canvas extension
    if not name.endswith(".canvas"):
        name = f"{name}.canvas"

    path = VAULT_PATH / name

    # Basic safety: enforce vault confinement
    if not str(path.resolve()).startswith(str(VAULT_PATH.resolve())):
        raise ValueError("Invalid canvas name")

    return path


@app.get("/api/vault")
def list_vault():
    try:
        canvases = [
            f for f in os.listdir(VAULT_PATH)
            if f.endswith(".canvas")
        ]
        return jsonify({"ok": True, "canvases": canvases})
    except Exception as e:
        print("Error reading vault:", e)
        return jsonify({"ok": False, "error": "read_vault_failed"}), 500


@app.get("/api/canvas/<name>")
def get_canvas(name):
    try:
        path = get_canvas_path(name)
    except ValueError:
        return jsonify({"ok": False, "error": "invalid_canvas_name"}), 400

    if not path.exists():
        # Return empty flat structure
        return jsonify({
            "nodes": [],
            "edges": [],
            "version": 0,
        })

    try:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
    except json.JSONDecodeError as e:
        print("Error parsing canvas JSON:", e)
        return jsonify({"ok": False, "error": "parse_canvas_failed"}), 500
    except Exception as e:
        print("Error reading canvas:", e)
        return jsonify({"ok": False, "error": "read_canvas_failed"}), 500

    # Migration logic:
    # If the file has a "stage" wrapper (old format), unwrap it.
    if "stage" in data and isinstance(data["stage"], dict):
        stage = data["stage"]
        nodes = stage.get("nodes", [])
        edges = stage.get("edges", [])
    else:
        # New flat format
        nodes = data.get("nodes", [])
        edges = data.get("edges", [])

    # Ensure we return lists
    if not isinstance(nodes, list):
        nodes = []
    if not isinstance(edges, list):
        edges = []

    version = data.get("version", 0)

    return jsonify({
        "nodes": nodes,
        "edges": edges,
        "version": version,
    })


@app.post("/api/canvas/<name>")
def save_canvas(name):
    try:
        path = get_canvas_path(name)
    except ValueError:
        return jsonify({"ok": False, "error": "invalid_canvas_name"}), 400

    data = request.get_json(force=True) or {}

    # Read flat nodes/edges directly
    nodes = data.get("nodes")
    edges = data.get("edges")

    safe_nodes = nodes if isinstance(nodes, list) else []
    safe_edges = edges if isinstance(edges, list) else []

    # Handle version bump
    new_version = 1
    try:
        if path.exists():
            with path.open("r", encoding="utf-8") as f:
                existing = json.load(f)
            existing_version = existing.get("version", 0)
            if isinstance(existing_version, (int, float)):
                new_version = int(existing_version) + 1
    except Exception as e:
        print("Error reading existing canvas for version:", e)

    # Save as flat structure
    payload = {
        "nodes": safe_nodes,
        "edges": safe_edges,
        "version": new_version,
    }

    try:
        with path.open("w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        return jsonify({"ok": True})
    except Exception as e:
        print("Error writing canvas:", e)
        return jsonify({"ok": False, "error": "write_canvas_failed"}), 500


def calculate_updates(original_content, modified_file_path):
    print(f"--> Calculating updates for: {modified_file_path}")
    try:
        if not original_content: return []

        with open(modified_file_path, 'r', encoding='utf-8') as f:
            new_state = json.load(f)
        
        updates = []
        
        # --- NODES DIFF ---
        client_nodes = {n['id']: n for n in original_content.get('nodes', [])}
        server_nodes_map = {n['id']: n for n in new_state.get('nodes', [])}
        
        # 1. Check for NODE ADDS and UPDATES
        for server_node in new_state.get('nodes', []):
            nid = server_node['id']
            client_node = client_nodes.get(nid)
            
            if not client_node:
                print(f"   [Diff] New Node: {nid}")
                updates.append({ "op": "add", "node": server_node })
            else:
                changes = {}
                if server_node.get('text') != client_node.get('text'): changes['text'] = server_node.get('text', '')
                if server_node.get('color') != client_node.get('color'): changes['color'] = server_node.get('color', '')
                
                # Geometry
                if server_node.get('x') != client_node.get('x'): changes['x'] = server_node.get('x')
                if server_node.get('y') != client_node.get('y'): changes['y'] = server_node.get('y')
                if server_node.get('width') != client_node.get('width'): changes['width'] = server_node.get('width')
                if server_node.get('height') != client_node.get('height'): changes['height'] = server_node.get('height')

                if changes:
                    updates.append({ "op": "update", "id": nid, **changes })

        # 2. Check for NODE DELETES
        for nid in client_nodes:
            if nid not in server_nodes_map:
                print(f"   [Diff] Delete Node: {nid}")
                updates.append({ "op": "delete", "id": nid })

        # --- EDGES DIFF ---
        client_edges = {e['id']: e for e in original_content.get('edges', [])}
        server_edges_map = {e['id']: e for e in new_state.get('edges', [])}

        # 3. Check for EDGE ADDS and UPDATES
        for server_edge in new_state.get('edges', []):
            eid = server_edge['id']
            client_edge = client_edges.get(eid)

            if not client_edge:
                print(f"   [Diff] New Edge: {eid}")
                updates.append({ "op": "add_edge", "edge": server_edge })
            else:
                edge_changes = {}
                if server_edge.get('label') != client_edge.get('label'): edge_changes['label'] = server_edge.get('label')
                if server_edge.get('color') != client_edge.get('color'): edge_changes['color'] = server_edge.get('color')
                
                if edge_changes:
                    updates.append({ "op": "update_edge", "id": eid, **edge_changes })

        # 4. Check for EDGE DELETES
        for eid in client_edges:
            if eid not in server_edges_map:
                print(f"   [Diff] Delete Edge: {eid}")
                updates.append({ "op": "delete_edge", "id": eid })

        print(f"--> [Diff] Total operations: {len(updates)}")
        return updates
    except Exception as e:
        print(f"Diff calculation error: {e}")
        return []


@app.route('/LaToile', methods=['POST'])
def receive_canvas_path():
    # try:
        data = request.get_json()
        print(list(data.keys()))
        full_path = os.path.join(os.path.dirname(__file__), "vault", data['graph_id'])
        # full_path, is_remote = resolve_path(data)
        # print(is_remote)
        # if not full_path: return jsonify({'error': 'No path'}), 400
        print(full_path)
        # sync_if_remote(full_path, data, is_remote)
        
        print(f"LaToile executing on: {full_path}")
        resulting_data = hub_utils.manual_analyze_file(full_path)

        print(resulting_data)
        
        response = {'message': f'LaToile executed: {full_path}', 'status': 'success'}
        
        # if is_remote:
        response['updates'] = calculate_updates(data.get('canvas_content'), full_path)
        print(response['updates'])
        # Prepare additional (optional) images payload
        images_payload = []
        for image_path in resulting_data.get("image_paths", []):
            updated_image_path = os.path.join(os.path.dirname(full_path), image_path)
            with open(updated_image_path, 'rb') as img_f:
                b64 = base64.b64encode(img_f.read()).decode('utf-8')
            images_payload.append({"path": image_path, "b64_image": b64})
        response['images'] = images_payload
        
        return jsonify(response)
    # except Exception as e:
    #     print(f"Error: {e}")
    #     return jsonify({'error': str(e)}), 500

@app.route("/AppEngine", methods = ["POST"])
def execute_app_engine(): 
    # try:
    data = request.get_json()
    print(list(data.keys()))
    full_path = os.path.join(os.path.dirname(__file__), "vault", data['graph_id'])
    selected_node_ids = data.get("selected_node_ids")
            
    print(f"Engine executing on: {full_path}")
    resulting_data = hub_engine.handle_graph(full_path, selected_node_ids)
    
    response = {'message': f'Engine executed: {full_path}', 'status': 'success'}
    # if is_remote:
    canvas_content = data.get('canvas_content')
    if canvas_content is not None:
        response['updates'] = calculate_updates(canvas_content, full_path)
    else:
        response['updates'] = []
    print(response['updates'])

    return jsonify(response)
    # except Exception as e:
    #     tb = traceback.format_exc()
    #     print('Failed - Error ', e)
    #     print(tb)
    #     return jsonify({'error': str(e), 'traceback': tb}), 500



@app.route("/cOdEaRtIsT", methods = ["POST"])
def execute_code_artist(): 
    try:
        data = request.get_json()
        full_path = os.path.join(os.path.dirname(__file__), "vault", data['graph_id'])
        selected_node_ids = data.get("selected_node_ids")
        
        print(f"cOdEaRtIsT executing on: {full_path}")
        hub_builder.handle_graph(full_path, selected_node_ids)
        
        response = {'message': f'cOdEaRtIsT executed: {full_path}', 'status': 'success'}
        response['updates'] = calculate_updates(data.get('canvas_content'), full_path)
        print(response)
        return jsonify(response)
    except Exception as e:
        print(str(e))
        return jsonify({'error': str(e)}), 500
    

@app.route("/cOdEaRtIsT/do_display", methods = ["POST"])
def codeartist_display(): 
    try:
        data = request.get_json()
        graph_id = data["graph_id"]

        full_path = os.path.join(os.path.dirname(__file__), "vault", graph_id)
        selected_node_ids = data.get("selected_node_ids")
        
        
        print(f"CodeArtist display executing on: {full_path}")
        # May return images, along other types of files. 
        resulting_data = hub_builder.show_internals(full_path, selected_node_ids, as_html = True, base_url = os.path.join("/vault", "code_artist"))
        
        
        response = {'message': f'CodeArtist executed: {full_path}',
                     'status': 'success', 
                     "updates": [],
                     "images": [
            {"path": p, "url": f"/vault/{p}".replace("//", "/")}
            for p in resulting_data.get("images_paths", [])
        ],}
      
        return jsonify(response)
    except Exception as e:
        print('Failed - Error ', e)
        return jsonify({'error': str(e)}), 500
    


@app.route("/cOdEaRtIsT/execute_code", methods = ['POST'])
def execute_code_for_codeartist(): 
    try: 
        
        data = request.get_json()
        graph_id = data["graph_id"]

        full_path = os.path.join(os.path.dirname(__file__), "vault", graph_id)
        selected_node_ids = data.get("selected_node_ids")
        
        print('CodeArtist executing backend tests on ', full_path)
        resulting_data = hub_builder.handle_node_backend_exec(full_path, selected_node_ids, data.get("query", ""), as_html = True, base_url= os.path.join("/vault", "code_artist_code_exec")) # contains the potentially created image paths 

        response = {'message': f'cOdEaRtIsT executed: {full_path}',
                     'status': 'success', 
                     "updates": [], 
                      "images": [
            {"path": p, "url": f"/vault/{p}".replace("//", "/")}
            for p in resulting_data.get("images_paths", [])
        ],}
        
        return jsonify(response)
    except Exception as e: 
        tb = traceback.format_exc()
        print('Failed - Error ', e)
        print(tb)
        return jsonify({'error': str(e), 'traceback': tb}), 500


@app.route("/AppEngine/display_nodes", methods=["POST"])
def app_engine_display_internals():
    data = request.get_json()
    graph_id = data["graph_id"]

    full_path = os.path.join(os.path.dirname(__file__), "vault", graph_id)
    selected_node_ids = data.get("selected_node_ids")

    print(f"AppEngine display executing on: {full_path}")

    # For the web app: embed images as HTML tags with the correct base URL
    # Example: images under /vault/app_engine_source/<filename>
    resulting_data = hub_engine.show_internals(
        full_path,
        selected_node_ids,
        as_html=True,
        base_url=os.path.join("/vault", "app_engine_source"),
    )

    response = {
        "message": f"AppEngine executed: {full_path}",
        "status": "success",
        # Updates are delivered via the BackendUpdateAction queue
        # and consumed by the frontend poller, so this can be empty:
        "updates": [],
        "images": [
            {"path": p, "url": f"/vault/{p}".replace("//", "/")}
            for p in resulting_data.get("images_paths", [])
        ],
    }

    return jsonify(response)


@app.route("/AppEngine/get_tools", methods=["POST"])
def get_app_engine_tools():
    try:
        data = request.get_json() or {}
        graph_id = data.get("graph_id")
        selected_node_ids = data.get("selected_node_ids")
        print(f"[AppEngine/get_tools] graph_id={graph_id}, selected_node_ids={selected_node_ids}")

        raw_tools = hub_engine.load_tools_from_source("hub_engine")
        formatted = hub_utils._format_tools_menu(raw_tools)

        tools_list = []
        for k, clean in zip(raw_tools.keys(), formatted):
            name = k.replace('_', " ").title()
            desc = raw_tools[k]['raw_info']
            tools_list.append({"name": name, "desc": desc, "content": clean['content']})

        return jsonify({"tools": tools_list})
    except Exception as e:
        tb = traceback.format_exc()
        print("[AppEngine/get_tools] Error:", e)
        print(tb)
        return jsonify({'error': str(e)}), 500
    

@app.route("/cOdEaRtIsT/get_tools", methods=["POST"])
def get_codeartist_tools():
    try:
        data = request.get_json() or {}
        graph_id = data.get("graph_id")
        selected_node_ids = data.get("selected_node_ids")
        print(f"[CodeArtistTools] graph_id={graph_id}, selected_node_ids={selected_node_ids}")

        raw_tools = hub_builder.load_tools_from_source("hub_builder_utils")
        formatted = hub_utils._format_tools_menu(raw_tools)

        # print(formatted)  # list of dict title, content...

        tools_list = []
        for k, clean in zip(raw_tools.keys(), formatted):
            print(k)
            name = k.replace('_', " ").title()
            desc = raw_tools[k]['raw_info']
            tools_list.append({
                "id": k,
                "name": name,
                "desc": desc,
                "content": clean['content'],
            })

        return jsonify({"tools": tools_list})
    except Exception as e:
        tb = traceback.format_exc()
        print("[AppEngine/get_tools] Error:", e)
        print(tb)
        return jsonify({'error': str(e)}), 500


@app.route('/LaToile/all_tools_heuristics', methods=['POST'])
def get_all_tools_heuristics():
    data = request.get_json()
    print(data)
    full_path = data['graph_id']    
    if not full_path: return jsonify({'error': 'Missing path'}), 400
    
    try:
        tools_path = os.path.join(os.path.dirname(full_path), 'tools.json')
        if not os.path.exists(tools_path): return jsonify({'error': 'tools.json not found'}), 404

        with open(tools_path) as f:
            tools = json.load(f)
            
        heuristics = [{'name': k, 'type': 'Heuristic', 'desc': v['desc']} for k, v in tools.get('available_heuristics', {}).items()]
        tool_list = [{'name': k, 'type': 'Tool', 'desc': v['desc']} for k, v in tools.get('available_tools', {}).items()]
        return jsonify({'heuristics': heuristics, 'tools': tool_list})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ==============================
# NEW ROUTE FOR SURGEON 
# ==============================
@app.route('/Surgeon/basic', methods=['POST'])
def surgeon_basic(): 

    print('inside !')
    data = request.get_json()
    print(data)
    full_path = os.path.join(VAULT_PATH, data['graph_id'])
    if not full_path: return jsonify({'error': 'Missing path'}), 400
    print(f"Surgeon is executing on: {full_path}")
    print(data['extra'])
    
    tool_id = data['extra']['tool_id']
    func = getattr(hub_surgeon, tool_id)
    func(
        full_path,
        data['extra']['node_id'],
        data['extra']['selected_text'],
        data['extra']['instruction'],
        **{k: v for k, v in data['extra'].items()
           if k not in ['node_id', 'selected_text', 'instruction', 'tool_id']}
    )
    
    response = {'message': f'AppEngine executed {tool_id} at {full_path}', 'status': 'success'}
    return jsonify(response)

@app.route("/surgeon/available_tools", methods=["POST"])
def get_surgeon_tools():
    try:
        data = request.get_json() or {}
        graph_id = data.get("graph_id")
        selected_node_ids = data.get("selected_node_ids")
        print(f"[SurgeonTools] graph_id={graph_id}, selected_node_ids={selected_node_ids}")

        raw_tools = hub_builder.load_tools_from_source("hub_surgeon")
        formatted = hub_utils._format_tools_menu(raw_tools)

        print(formatted)  # list of dict title, content...

        tools_list = []
        for k, clean in zip(raw_tools.keys(), formatted):
            print(k)
            name = k.replace('_', " ").title()
            desc = raw_tools[k]['raw_info']
            tools_list.append({
                "id": k,            # function key used by getattr
                "name": name,       # human label
                "desc": desc,
                "content": clean['content'],
                "func": k,          # optional, but keeps both if you want
            })
        print(tools_list)
        return jsonify({"tools": tools_list})
    except Exception as e:
        tb = traceback.format_exc()
        print("[Surgeon/get_tools] Error:", e)
        print(tb)
        return jsonify({'error': str(e)}), 500




@app.post("/api/canvas")
def create_canvas():
    data = request.get_json(force=True) or {}
    name = (data.get("name") or "").strip()

    if not name:
        return jsonify({"ok": False, "error": "missing_name"}), 400

    try:
        path = get_canvas_path(name)
    except ValueError:
        return jsonify({"ok": False, "error": "invalid_canvas_name"}), 400

    if path.exists():
        return jsonify({"ok": False, "error": "canvas_exists"}), 409

    # Create empty flat structure
    default_payload = {
        "nodes": [],
        "edges": [],
        "version": 0,
    }

    try:
        with path.open("w", encoding="utf-8") as f:
            json.dump(default_payload, f, indent=2)
        return jsonify({"ok": True})
    except Exception as e:
        print("Error creating canvas:", e)
        return jsonify({"ok": False, "error": "create_canvas_failed"}), 500

@app.route('/LaToile/updates', methods=['POST'])
def latoile_updates():
    body = request.get_json()
    # print(body)
    # print('called updates')
    data_path = body['graph_id']
    batches = hub_utils.get_updates_for_path(data_path)
    # print("Batches", batches)
    return jsonify({"batches": batches})

# @app.route("/")
# def health():
#     return jsonify({"status": "ok"})


if __name__ == "__main__":
    hub_utils.start_update_queue_cleanup_thread()
    app.run(host="0.0.0.0", port=4000, debug=True)
