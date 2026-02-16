// src/App.tsx
import type { FC, FormEvent } from 'react';
import { useCallback, useState } from 'react';
import { useStage } from './hooks/useStage';
import { useCommandPalette } from './hooks/useCommandPalette';

import LeftSidebar from './components/layout/LeftSidebar';
// import TopBar from './components/layout/TopBar';
import CanvasView from './components/canvas/CanvasView';
import CommandPalette from './components/command/CommandPalette';
import CanvasSelectModal from './components/layout/CanvasSelectModal';
import CanvasCreateModal from './components/layout/CanvasCreateModal';
import type { LaToileTool, EngineTool } from './types/graph';
import ToolsModal from './components/command/ToolsModal';
import CodeExecModal from './components/command/CodeExecModal';
import SurgeonModal from './components/command/SurgeonModal';
import { useTheme } from './hooks/useTheme';


const App: FC = () => {
  const {
  vaultList,
  currentCanvas,
  setCurrentCanvas,
  rfNodes,
  rfEdges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  addNode,
  newCanvasName,
  setNewCanvasName,
  handleCreateCanvas,
  selectedNodeIds,
  onSelectColor,
  onDeleteSelected,
  edgeStyleMode,
  setEdgeStyleMode,
  runLaToile,
  viewportCenter,
  setViewportCenter,
  openLaToileTools,
  handleLaToileToolSelected,
  runEngine,
  runEngineDisplay,
  openEngineTools,
  handleEngineToolSelected,
  runCodeArtist,
  runCodeArtistDisplay,
  openCodeArtistTools,
  handleCodeArtistToolSelected,
  runCodeArtistExecuteCode,
  startSurgeonFlow,
  isSurgeonModalOpen,
  setIsSurgeonModalOpen,
  surgeonTools,
  surgeonInstruction,
  setSurgeonInstruction,
  surgeonSelectedToolId,
  setSurgeonSelectedToolId,
  handleSurgeonConfirm,
  selectedEdgeId,
  onDeleteSelectedEdge,
  onSetEdgeColor
} = useStage();


  const {
    isOpen,
    input,
    setInput,
    close,
    suggestions,
    selectedIndex,
    setSelectedIndex,
    registerCommand,
    openWithCommand,
  } = useCommandPalette();

  const { theme, switchTheme, toggleTheme } = useTheme();  

  // Local UI state for modals
  const [isCanvasSelectOpen, setIsCanvasSelectOpen] = useState(false);
  const [isCanvasCreateOpen, setIsCanvasCreateOpen] = useState(false);
  const [isToolsModalOpen, setIsToolsModalOpen] = useState(false);
  const [tools, setTools] = useState<LaToileTool[]>([]);
  const [isLoadingTools, setIsLoadingTools] = useState(false);

  const [isEngineToolsModalOpen, setIsEngineToolsModalOpen] = useState(false);
  const [engineTools, setEngineTools] = useState<(LaToileTool | EngineTool)[]>([]);
  const [isLoadingEngineTools, setIsLoadingEngineTools] = useState(false);

  // NEW CodeArtist tools modal state
  const [isCodeArtistToolsModalOpen, setIsCodeArtistToolsModalOpen] = useState(false);
  const [codeArtistTools, setCodeArtistTools] = useState<EngineTool[]>([]);
  const [isLoadingCodeArtistTools, setIsLoadingCodeArtistTools] = useState(false);

  const [isCodeExecModalOpen, setIsCodeExecModalOpen] = useState(false);
  const [codeExecQuery, setCodeExecQuery] = useState('');

  const openToolsFlow = useCallback(async () => {
    setIsLoadingTools(true);
    const fetched = await openLaToileTools();
    setIsLoadingTools(false);
    if (fetched && fetched.length > 0) {
      setTools(fetched);
      setIsToolsModalOpen(true);
    }
  }, [openLaToileTools]);

  const openEngineToolsFlow = useCallback(async () => {
    setIsLoadingEngineTools(true);
    const fetched = await openEngineTools();
    setIsLoadingEngineTools(false);
    if (fetched && fetched.length > 0) {
      setEngineTools(fetched);
      setIsEngineToolsModalOpen(true);
    }
  }, [openEngineTools]);

  const openCodeArtistToolsFlow = useCallback(async () => {
    setIsLoadingCodeArtistTools(true);
    const fetched = await openCodeArtistTools();
    setIsLoadingCodeArtistTools(false);
    if (fetched && fetched.length > 0) {
      setCodeArtistTools(fetched);
      setIsCodeArtistToolsModalOpen(true);
    }
  }, [openCodeArtistTools]);

  const handleRunCodeArtistExecuteCode = useCallback(async () => {
    const q = codeExecQuery.trim();
    setIsCodeExecModalOpen(false);
    if (!q) return;
    await runCodeArtistExecuteCode(q);
  }, [codeExecQuery, runCodeArtistExecuteCode]);

  const executeCommand = useCallback(
    (cmd: string) => {
      const trimmed = cmd.trim().toLowerCase();
      if (!trimmed) return;

      if (trimmed === 'theme retro') {
        switchTheme('retro');
      } else if (trimmed === 'theme corporate') {
        switchTheme('corporate');
      } else if (trimmed === 'toggle theme') {
        toggleTheme();
      } else if (trimmed === 'add node') {
        addNode();
      } else if (trimmed === 'edge style orthogonal' || trimmed === 'orthogonal edges') {
        setEdgeStyleMode('orthogonal');
      } else if (trimmed === 'edge style bezier' || trimmed === 'bezier edges') {
        setEdgeStyleMode('bezier');
      } else if (trimmed === 'toggle edge style') {
        setEdgeStyleMode((prev) => (prev === 'bezier' ? 'orthogonal' : 'bezier'));
      } else if (trimmed === 'execute latoile') {
        void runLaToile();
      } else if (trimmed === 'latoile tools') {
        void openToolsFlow();
      } else if (trimmed === 'execute engine') {
        void runEngine();
      } else if (trimmed === 'engine display') {
        void runEngineDisplay();
      } else if (trimmed === 'execute engine') {
        void runEngine();
      } else if (trimmed === 'engine display') {
        void runEngineDisplay();
      } else if (trimmed === 'engine tools') {
        void openEngineToolsFlow();
      } else if (trimmed === 'execute codeartist') {
        void runCodeArtist();
      } else if (trimmed === 'codeartist display') {
        void runCodeArtistDisplay();
      } else if (trimmed === 'codeartist tools') {
        void openCodeArtistToolsFlow();
      } else if (trimmed === 'codeartist execute code') {
        setCodeExecQuery('');
        setIsCodeExecModalOpen(true);
      } else if (trimmed === 'surgeon') {
        void startSurgeonFlow();
      } else if (trimmed === 'select canvas') {
        setIsCanvasSelectOpen(true);
      } else if (trimmed === 'create canvas') {
        setIsCanvasCreateOpen(true);
      } else {
        console.warn('Unknown command:', trimmed);
      }

      registerCommand(trimmed);
      close();
    },
    [
      addNode,
      close,
      openToolsFlow,
      openEngineToolsFlow,
      registerCommand,
      runLaToile,
      runEngine,
      runEngineDisplay,
      setEdgeStyleMode,
      setIsCanvasSelectOpen,
      setIsCanvasCreateOpen,
      runCodeArtist,
      runCodeArtistDisplay,
      openCodeArtistToolsFlow,
      setCodeExecQuery,
      setIsCodeExecModalOpen,
      startSurgeonFlow,
      switchTheme, 
      toggleTheme,
    ],
  );

  const handleCommandSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (suggestions.length > 0) {
      executeCommand(suggestions[selectedIndex]);
      return;
    }
    if (input.trim()) {
      executeCommand(input);
    } else {
      close();
    }
  };

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        background: 'var(--color-bg-main)',
        color: 'var(--color-text-main)',
      }}
    >
      <LeftSidebar
        onAddNode={addNode}
        onDeleteSelected={onDeleteSelected}
        onRunLaToile={() => void runLaToile()}
        onOpenLaToileTools={() => void openToolsFlow()}
        onRunEngine={() => void runEngine()}
        onOpenEngineTools={() => void openEngineToolsFlow()}
        onRunCodeArtist={() => void runCodeArtist()}
        onRunCodeArtistDisplay={() => void runCodeArtistDisplay()}
        onOpenCodeArtistTools={() => void openCodeArtistToolsFlow()}
        onOpenCodeArtistExecuteCode={() => {
          setCodeExecQuery('');
          setIsCodeExecModalOpen(true);
        }}
        onRunSurgeon={() => void startSurgeonFlow()}
      />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* TopBar removed */}

        <CanvasView
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        selectedNodeIds={selectedNodeIds}
        onSelectColor={onSelectColor}
        onDeleteSelected={onDeleteSelected}
        edgeStyleMode={edgeStyleMode}
        onViewportCenterChange={setViewportCenter}
        selectedEdgeId={selectedEdgeId}
        onDeleteSelectedEdge={onDeleteSelectedEdge}
        onRunLaToile={() => void runLaToile()}
        onRunEngine={() => void runEngine()}
        onRunEngineDisplay={() => void runEngineDisplay()}
        onRunCodeArtist={() => void runCodeArtist()}
        onRunCodeArtistDisplay={() => void runCodeArtistDisplay()}
        onOpenCodeArtistExecuteCode={() => {
          setCodeExecQuery('');
          setIsCodeExecModalOpen(true);
        }}
        onRunSurgeon={() => void startSurgeonFlow()}
        // NEW:
        onOpenLaToileTools={() => void openToolsFlow()}
        onOpenEngineTools={() => void openEngineToolsFlow()}
        onOpenCodeArtistTools={() => void openCodeArtistToolsFlow()}
      />

      </div>

      <CommandPalette
        isOpen={isOpen}
        input={input}
        setInput={setInput}
        onSubmit={handleCommandSubmit}
        onClose={close}
        suggestions={suggestions}
        selectedIndex={selectedIndex}
        setSelectedIndex={setSelectedIndex}
        onPickSuggestion={executeCommand}
      />

      <CanvasSelectModal
        isOpen={isCanvasSelectOpen}
        vaultList={vaultList}
        currentCanvas={currentCanvas}
        onSelectCanvas={(name) => {
          setCurrentCanvas(name);
          setIsCanvasSelectOpen(false);
        }}
        onClose={() => setIsCanvasSelectOpen(false)}
      />

      <CanvasCreateModal
        isOpen={isCanvasCreateOpen}
        newCanvasName={newCanvasName}
        setNewCanvasName={setNewCanvasName}
        onCreate={async () => {
          await handleCreateCanvas();
          setIsCanvasCreateOpen(false);
        }}
        onClose={() => setIsCanvasCreateOpen(false)}
      />

      <ToolsModal
        isOpen={isToolsModalOpen}
        title="LaToile Tools"
        tools={tools}
        onSelect={async (tool) => {
          setIsToolsModalOpen(false);
          await handleLaToileToolSelected(tool);
        }}
        onClose={() => setIsToolsModalOpen(false)}
      />

      <ToolsModal
        isOpen={isEngineToolsModalOpen}
        title="Engine Tools"
        tools={engineTools}
        onSelect={async (tool) => {
          setIsEngineToolsModalOpen(false);
          await handleEngineToolSelected(tool);
        }}
        onClose={() => setIsEngineToolsModalOpen(false)}
      />

      <ToolsModal
        isOpen={isCodeArtistToolsModalOpen}
        title="CodeArtist Tools"
        tools={codeArtistTools}
        onSelect={async (tool) => {
          setIsCodeArtistToolsModalOpen(false);
          await handleCodeArtistToolSelected(tool as EngineTool);
        }}
        onClose={() => setIsCodeArtistToolsModalOpen(false)}
      />

      <CodeExecModal
        isOpen={isCodeExecModalOpen}
        title="CodeArtist Execute Code"
        placeholder="Enter test / command for CodeArtist…"
        query={codeExecQuery}
        setQuery={setCodeExecQuery}
        onConfirm={handleRunCodeArtistExecuteCode}
        onCancel={() => setIsCodeExecModalOpen(false)}
      />

      <SurgeonModal
        isOpen={isSurgeonModalOpen}
        tools={surgeonTools}
        selectedToolId={surgeonSelectedToolId}
        setSelectedToolId={setSurgeonSelectedToolId}
        instruction={surgeonInstruction}
        setInstruction={setSurgeonInstruction}
        onConfirm={handleSurgeonConfirm}
        onCancel={() => setIsSurgeonModalOpen(false)}
      />
    </div>
  );
};

export default App;



