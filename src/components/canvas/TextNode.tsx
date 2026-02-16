// src/components/canvas/TextNode.tsx
import React, {
  FC,
  KeyboardEvent,
  ChangeEvent,
  FocusEvent,
  type CSSProperties,
} from 'react';
import type { NodeProps } from '@xyflow/react';
import { Handle, Position, useReactFlow, NodeResizer } from '@xyflow/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { NodeData } from '../../types/canvas';

// const colorIndexToBorder = (color: string | undefined): string => {
//   switch (color ?? "0") {
//     case "1":
//       return '#f87171'; // red
//     case "2":
//       return '#fb923c'; // orange
//     case "3":
//       return '#facc15'; // yellow
//     case "4":
//       return '#4ade80'; // green
//     case "5":
//       return '#60a5fa'; // blue
//     case "6":
//       return '#a855f7'; // violet
//     case "0":
//     default:
//       return '#374151'; // gray
//   }
// };
const colorIndexToBorder = (color: string | undefined): string => {
  const idx = color ?? '0';
  return `var(--node-color-${idx})`;
};


const MarkdownRenderer: FC<{ content: string }> = ({ content }) => {
  return (
    <div className="text-node-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={{
          h1: (props) => <h1 {...props} />,
          h2: (props) => <h2 {...props} />,
          p: (props) => <p {...props} />,
          code: ({ inline, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className ?? '');

            if (inline) {
              return (
                <code className="text-node-inline-code" {...props}>
                  {children}
                </code>
              );
            }

            if (match) {
              return (
                <SyntaxHighlighter
                  style={oneDark}
                  language={match[1]}
                  PreTag="div"
                  customStyle={{}}
                  codeTagProps={{}}
                  {...props}
                >
                  {String(children).replace(/\n$/, '')}
                </SyntaxHighlighter>
              );
            }

            return (
              <pre className="text-node-code-block">
                <code {...props}>{children}</code>
              </pre>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

const TextNode: FC<NodeProps<NodeData>> = ({ id, data, selected, style }) => {
  const { setNodes } = useReactFlow();

  // Prefer size from React Flow (style), fall back to data, then default
  const width = (style?.width as number | undefined) ?? data.width ?? 150;
  const height = (style?.height as number | undefined) ?? data.height ?? 60;

  const borderColor = colorIndexToBorder(data.color);
  const isEditing = Boolean((data as any).isEditing);

  const updateNodeData = (partial: Partial<NodeData> & { isEditing?: boolean }) => {
    setNodes((nodes) =>
      nodes.map((n) =>
        n.id === id
          ? {
              ...n,
              data: {
                ...n.data,
                ...partial,
              },
              // also keep style in sync so reactFlowToStored sees new width/height
              style: {
                ...(n.style ?? {}),
                ...(partial.width !== undefined ? { width: partial.width } : {}),
                ...(partial.height !== undefined ? { height: partial.height } : {}),
              },
            }
          : n,
      ),
    );
  };

  const handleResize = (_evt: any, params: { width: number; height: number }) => {
    // Only update dimensions, not position - let React Flow handle positioning
    updateNodeData({
      width: params.width,
      height: params.height,
    });
  };

  // --- NEW: edge drag behavior ---------------------------------
  const handlePointerDown =
    (side: 'left' | 'right' | 'top' | 'bottom') =>
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      e.preventDefault();

      const startX = e.clientX;
      const startY = e.clientY;
      const startWidth = width;
      const startHeight = height;

      const onMove = (evt: PointerEvent) => {
        const dx = evt.clientX - startX;
        const dy = evt.clientY - startY;

        let newWidth = startWidth;
        let newHeight = startHeight;

        if (side === 'left') {
          newWidth = Math.max(80, startWidth - dx);
        } else if (side === 'right') {
          newWidth = Math.max(80, startWidth + dx);
        } else if (side === 'top') {
          newHeight = Math.max(40, startHeight - dy);
        } else if (side === 'bottom') {
          newHeight = Math.max(40, startHeight + dy);
        }

        updateNodeData({ width: newWidth, height: newHeight });
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };
  // --------------------------------------------------------------

  const startEditing = () => {
    updateNodeData({ isEditing: true });
  };

  const finishEditing = (save: boolean) => {
    if (!save) {
      updateNodeData({ isEditing: false });
      return;
    }
    updateNodeData({ isEditing: false });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      finishEditing(false);  // cancel, revert if you later add revert logic
    }
    // NOTE: Enter is now untouched -> default behavior = new line
  };

  const handleBlur = (_e: FocusEvent<HTMLTextAreaElement>) => {
    finishEditing(true);     // save on click outside / focus loss
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    updateNodeData({ text: e.target.value });
  };

  const commitSelection = (target: HTMLTextAreaElement) => {
    const start = target.selectionStart ?? 0;
    const end = target.selectionEnd ?? 0;
    const text = target.value;
    const selected = text.slice(start, end);

    console.log('[TextNode] commitSelection for node', id, {
      selectionStart: start,
      selectionEnd: end,
      selectedText: selected,
    });

    // Only store if there's a non-empty selection
    if (start !== end) {
      updateNodeData({
        selectionStart: start,
        selectionEnd: end,
      } as any);
    }
  };

  const handleSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    commitSelection(target);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    commitSelection(target);
  };

  const handleDoubleClick = () => {
    startEditing();
  };

  return (
    <div
      onDoubleClick={handleDoubleClick}
      className="text-node"
      style={{ width, height, borderColor }}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={80}
        minHeight={40}
        onResize={handleResize}
        handleClassName="text-node-resizer-handle"
        lineClassName="text-node-resizer-line"
      />

      <Handle
        id="top-source"
        type="source"
        position={Position.Top}
        className="text-node-handle"
      />
      <Handle
        id="top-target"
        type="target"
        position={Position.Top}
        className="text-node-handle"
      />

      <Handle
        id="right-source"
        type="source"
        position={Position.Right}
        className="text-node-handle"
      />
      <Handle
        id="right-target"
        type="target"
        position={Position.Right}
        className="text-node-handle"
      />

      <Handle
        id="bottom-source"
        type="source"
        position={Position.Bottom}
        className="text-node-handle"
      />
      <Handle
        id="bottom-target"
        type="target"
        position={Position.Bottom}
        className="text-node-handle"
      />

      <Handle
        id="left-source"
        type="source"
        position={Position.Left}
        className="text-node-handle"
      />
      <Handle
        id="left-target"
        type="target"
        position={Position.Left}
        className="text-node-handle"
      />

      {selected && (
        <>
          {/* Left edge */}
          <div
            onPointerDown={handlePointerDown('left')}
            className="text-node-edge-drag text-node-edge-drag--left"
          />
          {/* Right edge */}
          <div
            onPointerDown={handlePointerDown('right')}
            className="text-node-edge-drag text-node-edge-drag--right"
          />
          {/* Top edge */}
          <div
            onPointerDown={handlePointerDown('top')}
            className="text-node-edge-drag text-node-edge-drag--top"
          />
          {/* Bottom edge */}
          <div
            onPointerDown={handlePointerDown('bottom')}
            className="text-node-edge-drag text-node-edge-drag--bottom"
          />
        </>
      )}

      {isEditing ? (
        <textarea
          autoFocus
          value={data.text ?? ''}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          onSelect={handleSelect}
          onMouseUp={handleMouseUp} // important
          className="text-node__textarea"
        />
      ) : (
        <div className="text-node__content">
          <MarkdownRenderer content={data.text ?? ''} />
        </div>
      )}
    </div>
  );
};

export default TextNode;
