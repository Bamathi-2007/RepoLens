import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  File,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
} from 'lucide-react'

const SOURCE_EXTENSIONS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'py', 'go', 'rs', 'java',
  'rb', 'php', 'c', 'cpp', 'h', 'hpp', 'cs', 'swift', 'kt', 'vue', 'svelte', 'css', 'scss', 'html',
])

const CONFIG_EXTENSIONS = new Set([
  'json', 'yml', 'yaml', 'toml', 'ini', 'env', 'lock', 'xml', 'config',
])

const DOC_EXTENSIONS = new Set(['md', 'mdx', 'txt', 'rst', 'adoc'])

function isSafePath(path) {
  return typeof path === 'string' && path.length > 0 &&
    !path.startsWith('/') && !path.includes('\\') && !path.includes('\0') &&
    path.split('/').every((part) => part && part !== '.' && part !== '..')
}

function getFileVisual(fileName) {
  const lower = fileName.toLowerCase()
  const ext = lower.includes('.') ? lower.split('.').pop() : ''

  if (DOC_EXTENSIONS.has(ext) || lower === 'license' || lower === 'readme') {
    return { Icon: FileText, className: 'tree-item-icon--docs' }
  }
  if (CONFIG_EXTENSIONS.has(ext) || lower.startsWith('.env') || lower.endsWith('rc')) {
    return { Icon: FileJson, className: 'tree-item-icon--config' }
  }
  if (SOURCE_EXTENSIONS.has(ext)) {
    return { Icon: FileCode2, className: 'tree-item-icon--code' }
  }
  return { Icon: File, className: 'tree-item-icon--file' }
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

function makeTree(entries) {
  const nodes = new Map()
  const orderedEntries = [...entries]
    .filter((entry) => isSafePath(entry.path) && ['file', 'folder'].includes(entry.type))
    .sort((first, second) => first.path.localeCompare(second.path))

  for (const entry of orderedEntries) {
    const parts = entry.path.split('/')
    for (let index = 1; index < parts.length; index += 1) {
      const parentPath = parts.slice(0, index).join('/')
      if (!nodes.has(parentPath)) {
        nodes.set(parentPath, {
          path: parentPath,
          type: 'folder',
          size: 0,
          children: [],
        })
      }
    }

    nodes.set(entry.path, {
      ...entry,
      children: nodes.get(entry.path)?.children || [],
    })
  }

  const roots = []
  for (const node of nodes.values()) {
    const separator = node.path.lastIndexOf('/')
    if (separator < 0) {
      roots.push(node)
      continue
    }

    const parent = nodes.get(node.path.slice(0, separator))
    if (parent) parent.children.push(node)
    else roots.push(node)
  }

  const sortNodes = (siblings) => {
    siblings.sort((first, second) => {
      if (first.type !== second.type) return first.type === 'folder' ? -1 : 1
      return first.path.localeCompare(second.path)
    })
    siblings.forEach((node) => sortNodes(node.children))
  }
  sortNodes(roots)
  return { roots, allFolderPaths: [...nodes.values()].filter((n) => n.type === 'folder').map((n) => n.path) }
}

function TreeNode({ node, depth, collapsed, onToggle }) {
  const isFolder = node.type === 'folder'
  const isCollapsed = collapsed.has(node.path)
  const name = node.path.split('/').at(-1) || node.path

  if (isFolder) {
    const FolderIcon = isCollapsed ? Folder : FolderOpen
    const ChevronIcon = isCollapsed ? ChevronRight : ChevronDown

    return (
      <li className="tree-node">
        <button
          aria-expanded={!isCollapsed}
          className="tree-row tree-row--folder"
          onClick={() => onToggle(node.path)}
          style={{ '--tree-depth': depth }}
          title={node.path}
          type="button"
        >
          <ChevronIcon className="tree-chevron" size={14} aria-hidden="true" />
          <FolderIcon className="tree-item-icon tree-item-icon--folder" size={14} aria-hidden="true" />
          <span className="tree-node-name">{name}</span>
        </button>
        {!isCollapsed && node.children.length > 0 && (
          <ul className="tree-children">
            {node.children.map((child) => (
              <TreeNode
                collapsed={collapsed}
                depth={depth + 1}
                key={child.path}
                node={child}
                onToggle={onToggle}
              />
            ))}
          </ul>
        )}
      </li>
    )
  }

  const { Icon: FileIcon, className: iconClass } = getFileVisual(name)

  return (
    <li className="tree-node">
      <div className="tree-row tree-row--file" style={{ '--tree-depth': depth }} title={node.path}>
        <span style={{ width: 14, flexShrink: 0 }} aria-hidden="true" />
        <FileIcon className={`tree-item-icon ${iconClass}`} size={14} aria-hidden="true" />
        <span className="tree-node-name">{name}</span>
        <span className="tree-file-size">{formatBytes(node.size)}</span>
      </div>
    </li>
  )
}

function FileTree({ entries = [] }) {
  const [collapsed, setCollapsed] = useState(() => new Set())
  const { roots, allFolderPaths } = useMemo(() => makeTree(entries), [entries])
  const folderCount = entries.filter((entry) => entry.type === 'folder').length
  const fileCount = entries.filter((entry) => entry.type === 'file').length

  function toggle(path) {
    setCollapsed((current) => {
      const next = new Set(current)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  if (roots.length === 0) {
    return <p className="muted-copy">No file-tree entries were included in this analysis.</p>
  }

  return (
    <div className="file-tree">
      <div className="tree-toolbar">
        <span className="mono-label">
          {folderCount.toLocaleString()} folders / {fileCount.toLocaleString()} files
        </span>
        {allFolderPaths.length > 0 && (
          <div className="tree-toolbar-actions">
            <button
              className="tree-action-link"
              onClick={() => setCollapsed(new Set())}
              type="button"
            >
              Expand all
            </button>
            <button
              className="tree-action-link"
              onClick={() => setCollapsed(new Set(allFolderPaths))}
              type="button"
            >
              Collapse all
            </button>
          </div>
        )}
      </div>
      <div className="tree-scroll-box">
        <ul className="tree-list">
          {roots.map((node) => (
            <TreeNode
              collapsed={collapsed}
              depth={0}
              key={node.path}
              node={node}
              onToggle={toggle}
            />
          ))}
        </ul>
      </div>
    </div>
  )
}

export default FileTree
