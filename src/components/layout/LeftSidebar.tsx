// src/components/layout/LeftSidebar.tsx
import type { FC, ReactNode } from 'react';
import {
  MousePointer2,
  Plus,
  Trash2,
  Zap,
  Wrench,
  Cpu,
  Palette,
  Eye,
  FlaskConical,
  Stethoscope,
} from 'lucide-react';

interface LeftSidebarProps {
  onAddNode: () => void;
  onDeleteSelected: () => void;
  onRunLaToile: () => void;
  onOpenLaToileTools: () => void;
  onRunEngine: () => void;
  onOpenEngineTools: () => void;
  onRunCodeArtist: () => void;
  onRunCodeArtistDisplay: () => void;
  onOpenCodeArtistTools: () => void;
  onOpenCodeArtistExecuteCode?: () => void;
  onRunSurgeon: () => void;
}

type SidebarButtonId =
  | 'select'
  | 'add-node'
  | 'delete'
  | 'latoile'
  | 'latoile-tools'
  | 'engine'
  | 'engine-tools'
  | 'codeartist'
  | 'codeartist-display'
  | 'codeartist-tools'
  | 'codeartist-exec-code'
  | 'surgeon';

type SidebarButtonConfig = {
  id: SidebarButtonId;
  title: string;
  icon: ReactNode;
  onClick?: () => void;
};

const LeftSidebar: FC<LeftSidebarProps> = ({
  onAddNode,
  onDeleteSelected,
  onRunLaToile,
  onOpenLaToileTools,
  onRunEngine,
  onOpenEngineTools,
  onRunCodeArtist,
  onRunCodeArtistDisplay,
  onOpenCodeArtistTools,
  onOpenCodeArtistExecuteCode,
  onRunSurgeon,
}) => {
  const buttons: SidebarButtonConfig[] = [
    {
      id: 'select',
      title: 'Select tool',
      icon: <MousePointer2 size={14} />,
      onClick: undefined,
    },
    {
      id: 'add-node',
      title: 'Add node',
      icon: <Plus size={14} />,
      onClick: onAddNode,
    },
    {
      id: 'delete',
      title: 'Delete selected',
      icon: <Trash2 size={14} />,
      onClick: onDeleteSelected,
    },
    {
      id: 'latoile',
      title: 'Run LaToile',
      icon: <Zap size={14} />,
      onClick: onRunLaToile,
    },
    {
      id: 'latoile-tools',
      title: 'LaToile tools',
      icon: <Wrench size={14} />,
      onClick: onOpenLaToileTools,
    },
    {
      id: 'engine',
      title: 'Run Engine',
      icon: <Cpu size={14} />,
      onClick: onRunEngine,
    },
    {
      id: 'engine-tools',
      title: 'Engine tools',
      icon: <Wrench size={14} />,
      onClick: onOpenEngineTools,
    },
    {
      id: 'codeartist',
      title: 'Run CodeArtist',
      icon: <Palette size={14} />,
      onClick: onRunCodeArtist,
    },
    {
      id: 'codeartist-display',
      title: 'CodeArtist Display',
      icon: <Eye size={14} />,
      onClick: onRunCodeArtistDisplay,
    },
    {
      id: 'codeartist-tools',
      title: 'CodeArtist Tools',
      icon: <Wrench size={14} />,
      onClick: onOpenCodeArtistTools,
    },
    {
      id: 'codeartist-exec-code',
      title: 'CodeArtist Execute Code',
      icon: <FlaskConical size={14} />,
      onClick: onOpenCodeArtistExecuteCode,
    },
    {
      id: 'surgeon',
      title: 'Run TheSurgeon on selection',
      icon: <Stethoscope size={14} />,
      onClick: onRunSurgeon,
    },
  ];

  return (
    <div className="left-sidebar">
      {buttons.map((btn) => (
        <button
          key={btn.id}
          className="left-sidebar__button"
          title={btn.title}
          onClick={btn.onClick}
          type="button"
        >
          {btn.icon}
        </button>
      ))}
    </div>
  );
};

export default LeftSidebar;
