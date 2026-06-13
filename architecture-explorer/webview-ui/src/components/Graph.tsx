import React, { useMemo, useCallback } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  MiniMap, 
  Node, 
  Edge,
  useNodesState,
  useEdgesState,
  MarkerType,
  Handle,
  Position
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from 'dagre';
import { useStore } from '../store';
import { openFile } from '../vscode';

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = 'TB') => {
  const isHorizontal = direction === 'LR';
  dagreGraph.setGraph({ rankdir: direction });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: 220, height: 80 });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  nodes.forEach((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    node.targetPosition = isHorizontal ? Position.Left : Position.Top;
    node.sourcePosition = isHorizontal ? Position.Right : Position.Bottom;

    node.position = {
      x: nodeWithPosition.x - 220 / 2,
      y: nodeWithPosition.y - 80 / 2,
    };
    return node;
  });

  return { nodes, edges };
};

const CustomNode = ({ data, selected }: any) => {
  return (
    <div className={`px-4 py-3 rounded-lg shadow-md border-2 transition-all min-w-[200px] flex flex-col items-center justify-center ${selected ? 'border-white scale-105' : 'border-gray-800'} ${data.bgClass} text-white`}>
      <Handle type="target" position={Position.Top} className="w-2 h-2 bg-gray-400" />
      <div className="font-bold text-sm text-center mb-1 break-all">{data.label}</div>
      <div className="text-xs font-mono bg-black/20 px-2 py-0.5 rounded">Risk: {data.score}</div>
      <Handle type="source" position={Position.Bottom} className="w-2 h-2 bg-gray-400" />
    </div>
  );
};

const nodeTypes = {
  custom: CustomNode,
};

const Graph: React.FC = () => {
  const data = useStore(state => state.data);
  const selectedNodeId = useStore(state => state.selectedNodeId);
  const setSelectedNodeId = useStore(state => state.setSelectedNodeId);

  const { initialNodes, initialEdges } = useMemo(() => {
    if (!data) return { initialNodes: [], initialEdges: [] };

    const nodes: Node[] = [];
    const edges: Edge[] = [];
    
    const files = Object.keys(data.heatmap || {});
    
    files.forEach((file) => {
      const score = data.heatmap[file]?.riskScore || 0;
      
      let bgClass = 'bg-green-600';
      if (score > 80) bgClass = 'bg-red-600';
      else if (score > 60) bgClass = 'bg-orange-600';
      else if (score > 30) bgClass = 'bg-yellow-600';

      nodes.push({
        id: file,
        type: 'custom',
        position: { x: 0, y: 0 },
        data: { 
          label: file.split('/').pop(),
          score,
          bgClass
        }
      });
    });

    if (data.impactPredictions) {
      data.impactPredictions.forEach((pred: any) => {
        if (pred.impact?.directFiles) {
          pred.impact.directFiles.forEach((target: string) => {
            if (files.includes(target)) {
              edges.push({
                id: `${pred.file}-${target}`,
                source: pred.file,
                target: target,
                animated: true,
                style: { stroke: '#888', strokeWidth: 2 },
                markerEnd: { type: MarkerType.ArrowClosed, color: '#888' }
              });
            }
          });
        }
      });
    }

    const layouted = getLayoutedElements(nodes, edges, 'TB');
    return { initialNodes: layouted.nodes, initialEdges: layouted.edges };
  }, [data]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  React.useEffect(() => {
    setNodes(initialNodes.map(node => ({
      ...node,
      data: { ...node.data, selected: node.id === selectedNodeId },
      selected: node.id === selectedNodeId
    })));
    
    setEdges(initialEdges.map(edge => {
      const isConnected = edge.source === selectedNodeId || edge.target === selectedNodeId;
      return {
        ...edge,
        style: {
          stroke: isConnected ? '#ef4444' : '#555',
          strokeWidth: isConnected ? 3 : 2
        },
        markerEnd: { 
          type: MarkerType.ArrowClosed, 
          color: isConnected ? '#ef4444' : '#555' 
        }
      };
    }));
  }, [initialNodes, initialEdges, selectedNodeId, setNodes, setEdges]);

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
    openFile(node.id);
  }, [setSelectedNodeId]);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, [setSelectedNodeId]);

  return (
    <div className="w-full h-full bg-[#1e1e1e]">
      <ReactFlow 
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        fitView
        minZoom={0.1}
      >
        <Background color="#333" gap={16} />
        <Controls />
        <MiniMap nodeStrokeColor="#000" nodeColor="#333" maskColor="rgba(0,0,0,0.5)" />
      </ReactFlow>
    </div>
  );
};

export default Graph;
