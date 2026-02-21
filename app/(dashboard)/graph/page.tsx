'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Share2, RefreshCw, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

interface GraphNode {
  id: string;
  label: string;
  type: string;
  color: string;
  size: number;
  risk_score: number;
  community: number;
}
interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  weight: number;
  color: string;
}
interface CommunityData {
  community_id: number;
  size: number;
  node_types: Record<string, number>;
  dominant_pattern: string;
  risk_level: string;
  total_waste_value: number;
  total_revenue_value: number;
  key_nodes: string[];
  high_risk_entities: string[];
}

const TYPE_COLORS: Record<string, string> = {
  SKU: '#F0A500',
  Outlet: '#5B9CF6',
  Region: '#B57BFF',
  WasteSink: '#F0524F',
  Exception: '#FF7043',
};

const PATTERN_LABELS: Record<string, string> = {
  HIGH_WASTAGE_CLUSTER: 'High Wastage',
  EXCEPTION_PRONE_CLUSTER: 'Exception Prone',
  SKU_HEAVY_CLUSTER: 'SKU Heavy',
  MULTI_OUTLET_CLUSTER: 'Multi-Outlet',
  HIGH_PERFORMING_CLUSTER: 'High Performing',
  MIXED_CLUSTER: 'Mixed',
};

export default function GraphPage() {
  const [communities, setCommunities] = useState<CommunityData[]>([]);
  const [allNodes, setAllNodes] = useState<GraphNode[]>([]);
  const [allEdges, setAllEdges] = useState<GraphEdge[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<CommunityData | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'communities' | 'nodes'>('communities');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const positionsRef = useRef<Record<string, { x: number; y: number }>>({});

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [vizRes, commRes] = await Promise.all([
        fetch('/api/graph/visualization'),
        fetch('/api/graph/communities'),
      ]);
      const vizData = vizRes.ok ? await vizRes.json() : { nodes: [], edges: [] };
      const commData = commRes.ok ? await commRes.json() : { communities: [] };
      setAllNodes(vizData.nodes || []);
      setAllEdges(vizData.edges || []);
      setCommunities(commData.communities || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Draw community-level view
  const drawCommunityView = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || communities.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#0D1017';
    ctx.fillRect(0, 0, W, H);

    const total = communities.length;
    const positions: Record<number, { x: number; y: number }> = {};

    // Place communities in a circle
    communities.forEach((c, i) => {
      const angle = (i / total) * 2 * Math.PI - Math.PI / 2;
      const r = Math.min(W, H) * 0.32;
      positions[c.community_id] = {
        x: W / 2 + Math.cos(angle) * r,
        y: H / 2 + Math.sin(angle) * r,
      };
    });

    // Draw inter-community edges (based on shared node types)
    communities.forEach((c1, i) => {
      communities.forEach((c2, j) => {
        if (i >= j) return;
        const p1 = positions[c1.community_id];
        const p2 = positions[c2.community_id];
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });

    // Draw community blobs
    communities.forEach((c) => {
      const p = positions[c.community_id];
      const baseR = Math.sqrt(c.size) * 4 + 20;
      const isSelected = selectedCommunity?.community_id === c.community_id;

      // Glow for high-risk
      if (c.risk_level === 'HIGH' || c.high_risk_entities?.length > 0) {
        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, baseR + 20);
        grd.addColorStop(0, 'rgba(240,82,79,0.15)');
        grd.addColorStop(1, 'rgba(240,82,79,0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, baseR + 20, 0, 2 * Math.PI);
        ctx.fillStyle = grd;
        ctx.fill();
      }

      // Main circle
      ctx.beginPath();
      ctx.arc(p.x, p.y, baseR, 0, 2 * Math.PI);
      const fillColor =
        c.dominant_pattern === 'HIGH_WASTAGE_CLUSTER' ? 'rgba(240,82,79,0.2)' :
        c.dominant_pattern === 'EXCEPTION_PRONE_CLUSTER' ? 'rgba(240,165,0,0.2)' :
        c.dominant_pattern === 'HIGH_PERFORMING_CLUSTER' ? 'rgba(45,212,160,0.2)' :
        isSelected ? 'rgba(45,212,160,0.15)' : 'rgba(91,156,246,0.1)';
      ctx.fillStyle = fillColor;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(p.x, p.y, baseR, 0, 2 * Math.PI);
      ctx.strokeStyle = isSelected
        ? '#2DD4A0'
        : c.risk_level === 'HIGH' ? 'rgba(240,82,79,0.6)'
        : 'rgba(255,255,255,0.15)';
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.stroke();

      // Mini node-type dots inside bubble
      const nodeTypeEntries = Object.entries(c.node_types).slice(0, 5);
      nodeTypeEntries.forEach(([type, count], ti) => {
        const subAngle = (ti / nodeTypeEntries.length) * 2 * Math.PI;
        const subR = baseR * 0.45;
        const sx = p.x + Math.cos(subAngle) * subR;
        const sy = p.y + Math.sin(subAngle) * subR;
        const dotR = Math.min(Math.sqrt(count) * 2 + 3, 12);
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, 2 * Math.PI);
        ctx.fillStyle = TYPE_COLORS[type] || '#888';
        ctx.globalAlpha = 0.7;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Label
      ctx.fillStyle = '#F2EDDF';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`C${c.community_id}`, p.x, p.y + 4);

      ctx.fillStyle = 'rgba(242,237,223,0.55)';
      ctx.font = '9px monospace';
      ctx.fillText(`${c.size} nodes`, p.x, p.y + baseR + 14);
      ctx.fillText(PATTERN_LABELS[c.dominant_pattern] || c.dominant_pattern, p.x, p.y + baseR + 25);
    });

    // Store positions for click detection
    positionsRef.current = Object.fromEntries(
      communities.map((c) => [
        c.community_id.toString(),
        positions[c.community_id],
      ])
    );
  }, [communities, selectedCommunity]);

  // Draw individual nodes view (for selected community)
  const drawNodesView = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#0D1017';
    ctx.fillRect(0, 0, W, H);

    const nodes = selectedCommunity
      ? allNodes.filter((n) => n.community === selectedCommunity.community_id)
      : allNodes.slice(0, 100);

    const edges = allEdges.filter(
      (e) => nodes.some((n) => n.id === e.source) && nodes.some((n) => n.id === e.target)
    );

    if (nodes.length === 0) {
      ctx.fillStyle = 'rgba(242,237,223,0.3)';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('No nodes to display', W / 2, H / 2);
      return;
    }

    // Force-like layout: group by type
    const byType: Record<string, GraphNode[]> = {};
    nodes.forEach((n) => {
      if (!byType[n.type]) byType[n.type] = [];
      byType[n.type].push(n);
    });

    const positions: Record<string, { x: number; y: number }> = {};
    const typeList = Object.keys(byType);

    typeList.forEach((type, ti) => {
      const typeAngle = (ti / typeList.length) * 2 * Math.PI - Math.PI / 2;
      const typeR = Math.min(W, H) * 0.28;
      const cx = W / 2 + Math.cos(typeAngle) * typeR;
      const cy = H / 2 + Math.sin(typeAngle) * typeR;

      const typeNodes = byType[type];
      typeNodes.forEach((node, ni) => {
        const subAngle = (ni / typeNodes.length) * 2 * Math.PI;
        const subR = Math.min(30 + typeNodes.length * 4, 100);
        positions[node.id] = {
          x: cx + Math.cos(subAngle) * subR,
          y: cy + Math.sin(subAngle) * subR,
        };
      });
    });

    // Draw edges
    edges.forEach((e) => {
      const s = positions[e.source];
      const t = positions[e.target];
      if (!s || !t) return;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);
      ctx.strokeStyle = e.color || 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    // Draw nodes
    nodes.forEach((node) => {
      const p = positions[node.id];
      if (!p) return;
      const r = node.risk_score > 0.7 ? node.size / 2 + 3 : node.size / 2;

      // Risk glow
      if (node.risk_score > 0.6) {
        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r + 8);
        grd.addColorStop(0, 'rgba(240,82,79,0.3)');
        grd.addColorStop(1, 'rgba(240,82,79,0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 8, 0, 2 * Math.PI);
        ctx.fillStyle = grd;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
      ctx.fillStyle = node.color;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Selected node ring
      if (selectedNode?.id === node.id) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4, 0, 2 * Math.PI);
        ctx.strokeStyle = '#2DD4A0';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Label (only if not too many nodes)
      if (nodes.length < 60) {
        ctx.fillStyle = 'rgba(242,237,223,0.7)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.label.slice(0, 12), p.x, p.y + r + 10);
      }
    });

    positionsRef.current = positions;
  }, [allNodes, allEdges, selectedCommunity, selectedNode]);

  useEffect(() => {
    if (viewMode === 'communities') {
      drawCommunityView();
    } else {
      drawNodesView();
    }
  }, [viewMode, drawCommunityView, drawNodesView, loading]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (viewMode === 'communities') {
      // Check community hits
      for (const c of communities) {
        const p = positionsRef.current[c.community_id.toString()];
        if (!p) continue;
        const baseR = Math.sqrt(c.size) * 4 + 20;
        const dist = Math.sqrt((x - p.x) ** 2 + (y - p.y) ** 2);
        if (dist < baseR) {
          setSelectedCommunity(c.community_id === selectedCommunity?.community_id ? null : c);
          return;
        }
      }
      setSelectedCommunity(null);
    } else {
      // Check node hits
      const visibleNodes = selectedCommunity
        ? allNodes.filter((n) => n.community === selectedCommunity.community_id)
        : allNodes.slice(0, 100);
      for (const node of visibleNodes) {
        const p = positionsRef.current[node.id];
        if (!p) continue;
        const dist = Math.sqrt((x - p.x) ** 2 + (y - p.y) ** 2);
        if (dist < node.size / 2 + 5) {
          setSelectedNode(selectedNode?.id === node.id ? null : node);
          return;
        }
      }
      setSelectedNode(null);
    }
  };

  const totalNodes = allNodes.length;
  const totalEdges = allEdges.length;
  const anomalyCount = allNodes.filter((n) => n.risk_score > 0.5).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif italic text-2xl text-cream flex items-center gap-3">
            <Share2 className="text-signal-blue" size={28} />
            Business Graph Explorer
          </h1>
          <p className="text-cream-muted mt-1">
            {loading ? 'Loading graph...' : `${totalNodes} nodes · ${totalEdges} edges · ${communities.length} communities · ${anomalyCount} anomalies`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={fetchAll}>
            <RefreshCw size={14} />
            Refresh
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'communities' ? 'default' : 'ghost'}
            onClick={() => setViewMode('communities')}
          >
            Communities
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'nodes' ? 'default' : 'ghost'}
            onClick={() => setViewMode('nodes')}
          >
            Nodes
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 px-1">
        {Object.entries(TYPE_COLORS).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="font-mono text-[10px] text-cream-muted">{type}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 ml-4">
          <span className="w-2.5 h-2.5 rounded-full bg-signal-red/60 ring-1 ring-signal-red" />
          <span className="font-mono text-[10px] text-cream-muted">High Risk</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Canvas */}
        <div className="col-span-9">
          <Card className="!p-0 overflow-hidden relative">
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-ink/80 z-10">
                <p className="font-mono text-sm text-verd animate-pulse">Building graph...</p>
              </div>
            )}
            <canvas
              ref={canvasRef}
              width={900}
              height={600}
              className="w-full cursor-pointer"
              style={{ background: '#0D1017' }}
              onClick={handleCanvasClick}
            />
            {/* Hint */}
            {!loading && totalNodes === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Share2 size={48} className="text-ink-600 mb-4" />
                <p className="text-cream-muted text-sm">No graph data yet</p>
                <p className="text-cream-muted text-xs mt-1">Upload CSV files in Data Ingest first</p>
              </div>
            )}
            <div className="absolute bottom-3 left-3 font-mono text-[9px] text-cream-muted">
              {viewMode === 'communities'
                ? 'Click a community bubble to explore • Bubble size = node count'
                : 'Click a node to inspect • Nodes grouped by type'}
            </div>
          </Card>
        </div>

        {/* Side Panel */}
        <div className="col-span-3 space-y-4">
          {/* Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Graph Stats</CardTitle>
            </CardHeader>
            <div className="space-y-2 text-sm">
              {[
                { label: 'Total Nodes', value: totalNodes },
                { label: 'Total Edges', value: totalEdges },
                { label: 'Communities', value: communities.length },
                { label: 'Anomalies', value: anomalyCount, highlight: anomalyCount > 0 },
              ].map(({ label, value, highlight }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-cream-muted">{label}</span>
                  <span className={highlight ? 'text-signal-red font-mono' : 'text-cream font-mono'}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Selected Community Detail */}
          <AnimatePresence mode="wait">
            {selectedCommunity ? (
              <motion.div
                key={selectedCommunity.community_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card variant={selectedCommunity.risk_level === 'HIGH' ? 'amber' : 'default'}>
                  <CardHeader>
                    <div>
                      <CardLabel>Community {selectedCommunity.community_id}</CardLabel>
                      <CardTitle className="mt-1 text-sm">
                        {PATTERN_LABELS[selectedCommunity.dominant_pattern]}
                      </CardTitle>
                    </div>
                    <Badge
                      variant={
                        selectedCommunity.risk_level === 'HIGH' ? 'crit' :
                        selectedCommunity.risk_level === 'MEDIUM' ? 'warn' : 'live'
                      }
                    >
                      {selectedCommunity.risk_level}
                    </Badge>
                  </CardHeader>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-cream-muted">Nodes</span>
                      <span className="text-cream font-mono">{selectedCommunity.size}</span>
                    </div>
                    {selectedCommunity.total_revenue_value > 0 && (
                      <div className="flex justify-between">
                        <span className="text-cream-muted">Revenue</span>
                        <span className="text-verd font-mono">
                          ₹{selectedCommunity.total_revenue_value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>
                      </div>
                    )}
                    {Math.abs(selectedCommunity.total_waste_value) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-cream-muted">Waste</span>
                        <span className="text-signal-red font-mono">
                          ₹{Math.abs(selectedCommunity.total_waste_value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-ink-600">
                      <p className="text-cream-muted mb-1">Node Types</p>
                      {Object.entries(selectedCommunity.node_types).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between mt-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: TYPE_COLORS[type] || '#888' }}
                            />
                            <span className="text-cream-muted">{type}</span>
                          </div>
                          <span className="text-cream font-mono">{count}</span>
                        </div>
                      ))}
                    </div>
                    {selectedCommunity.high_risk_entities?.length > 0 && (
                      <div className="pt-2 border-t border-ink-600">
                        <p className="text-signal-red mb-1">High Risk Entities</p>
                        {selectedCommunity.high_risk_entities.slice(0, 5).map((e) => (
                          <p key={e} className="font-mono text-[9px] text-cream-muted truncate">{e}</p>
                        ))}
                      </div>
                    )}
                    <Button
                      size="sm"
                      className="w-full mt-2"
                      onClick={() => {
                        setViewMode('nodes');
                      }}
                    >
                      <ZoomIn size={12} />
                      View Nodes
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ) : (
              <Card className="text-center py-6">
                <Share2 size={24} className="text-ink-600 mx-auto mb-2" />
                <p className="text-cream-muted text-xs">
                  Click a community bubble to inspect it
                </p>
              </Card>
            )}
          </AnimatePresence>

          {/* Community List */}
          {communities.length > 0 && (
            <Card className="max-h-64 overflow-y-auto">
              <CardHeader>
                <CardTitle className="text-xs">All Communities</CardTitle>
              </CardHeader>
              <div className="space-y-1.5">
                {communities.map((c) => (
                  <button
                    key={c.community_id}
                    onClick={() => {
                      setSelectedCommunity(
                        selectedCommunity?.community_id === c.community_id ? null : c
                      );
                      setViewMode('communities');
                    }}
                    className={`w-full p-2 rounded text-left transition-colors ${
                      selectedCommunity?.community_id === c.community_id
                        ? 'bg-verd/10 border border-verd/30'
                        : 'bg-ink-800 hover:bg-ink-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-cream">C{c.community_id}</span>
                      <Badge
                        variant={c.risk_level === 'HIGH' ? 'crit' : c.risk_level === 'MEDIUM' ? 'warn' : 'live'}
                      >
                        {c.risk_level}
                      </Badge>
                    </div>
                    <p className="font-mono text-[9px] text-cream-muted mt-0.5">
                      {c.size} nodes · {PATTERN_LABELS[c.dominant_pattern] || c.dominant_pattern}
                    </p>
                    {c.total_revenue_value > 0 && (
                      <p className="font-mono text-[9px] text-verd">
                        ₹{c.total_revenue_value.toLocaleString('en-IN', { maximumFractionDigits: 0 })} rev
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
