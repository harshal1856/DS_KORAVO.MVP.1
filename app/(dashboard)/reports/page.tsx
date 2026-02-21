'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { FileText, Download, Calendar, Clock, Send } from 'lucide-react';

export default function ReportsPage() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportReady, setReportReady] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('daily');
  const [scheduleEnabled, setScheduleEnabled] = useState(false);

  const generateReport = async () => {
    setIsGenerating(true);
    setReportReady(false);

    await new Promise((r) => setTimeout(r, 3000));

    setIsGenerating(false);
    setReportReady(true);
  };

  const TEMPLATES = [
    {
      id: 'daily',
      name: 'Daily Operations Brief',
      desc: 'Anomalies, coverage, and action items',
      sections: ['Executive Summary', 'Anomaly Report', 'Coverage Analysis', 'Action Items'],
    },
    {
      id: 'weekly',
      name: 'Weekly Performance Review',
      desc: 'Trends, patterns, and recommendations',
      sections: ['KPI Dashboard', 'Pattern Analysis', 'Week-over-Week', 'Recommendations'],
    },
    {
      id: 'incident',
      name: 'Incident Analysis',
      desc: 'Deep dive into specific events',
      sections: ['Incident Timeline', 'Root Cause Analysis', 'Impact Assessment', 'Prevention Plan'],
    },
  ];

  const PAST_REPORTS = [
    { id: '1', name: 'Daily Brief - Feb 20', date: '2026-02-20', type: 'daily', size: '2.4 MB' },
    { id: '2', name: 'Weekly Review - Week 7', date: '2026-02-17', type: 'weekly', size: '4.1 MB' },
    { id: '3', name: 'Incident: Night Shift Gap', date: '2026-02-15', type: 'incident', size: '1.8 MB' },
    { id: '4', name: 'Daily Brief - Feb 14', date: '2026-02-14', type: 'daily', size: '2.2 MB' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif italic text-2xl text-cream flex items-center gap-3">
          <FileText className="text-signal-purple" size={28} />
          Executive Reports
        </h1>
        <p className="text-cream-muted mt-1">
          Generate PDF reports with SAGE-powered insights
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Report Generator */}
        <div className="col-span-8 space-y-6">
          {/* Template Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Report Template</CardTitle>
            </CardHeader>
            <div className="grid grid-cols-3 gap-4">
              {TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  onClick={() => setSelectedTemplate(template.id)}
                  className={`p-4 rounded-lg text-left transition-all border ${
                    selectedTemplate === template.id
                      ? 'bg-verd/10 border-verd/30'
                      : 'bg-ink-800 border-transparent hover:border-ink-600'
                  }`}
                >
                  <h3 className="font-serif text-cream mb-1">{template.name}</h3>
                  <p className="text-cream-muted text-xs mb-3">{template.desc}</p>
                  <div className="space-y-1">
                    {template.sections.map((section) => (
                      <p key={section} className="font-mono text-[9px] text-cream-dim">
                        • {section}
                      </p>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* Report Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Report Preview</CardTitle>
              {reportReady && (
                <Badge variant="live" dot>
                  Ready
                </Badge>
              )}
            </CardHeader>

            {isGenerating ? (
              <div className="h-64 flex flex-col items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  className="w-12 h-12 border-2 border-verd border-t-transparent rounded-full"
                />
                <p className="text-cream mt-4">Generating report...</p>
                <p className="text-cream-muted text-sm">SAGE is compiling insights</p>
              </div>
            ) : reportReady ? (
              <div className="space-y-4">
                <div className="aspect-[8.5/11] bg-white rounded-lg p-6 max-h-96 overflow-hidden">
                  <div className="border-b border-gray-200 pb-4 mb-4">
                    <h1 className="text-2xl font-bold text-gray-900">KORAVO</h1>
                    <p className="text-gray-600 text-sm">
                      {TEMPLATES.find((t) => t.id === selectedTemplate)?.name}
                    </p>
                    <p className="text-gray-400 text-xs">
                      Generated: {new Date().toLocaleDateString()}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-800 mb-2">
                        Executive Summary
                      </h2>
                      <div className="h-4 bg-gray-200 rounded w-full mb-2" />
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                      <div className="h-4 bg-gray-200 rounded w-5/6" />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="p-3 bg-gray-100 rounded">
                          <div className="h-8 bg-gray-300 rounded mb-2" />
                          <div className="h-3 bg-gray-200 rounded w-2/3" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button className="flex-1">
                    <Download size={14} />
                    Download PDF
                  </Button>
                  <Button variant="ghost" className="flex-1">
                    <Send size={14} />
                    Email Report
                  </Button>
                </div>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center">
                <FileText size={48} className="text-ink-600 mb-4" />
                <p className="text-cream-muted">
                  Select a template and generate your report
                </p>
              </div>
            )}
          </Card>

          {/* Generate Button */}
          <Button
            onClick={generateReport}
            loading={isGenerating}
            className="w-full"
            size="lg"
          >
            <FileText size={16} />
            Generate {TEMPLATES.find((t) => t.id === selectedTemplate)?.name}
          </Button>
        </div>

        {/* Sidebar */}
        <div className="col-span-4 space-y-4">
          {/* Schedule */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Scheduled Reports</CardTitle>
            </CardHeader>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock size={14} className="text-cream-muted" />
                  <span className="text-sm text-cream">Daily at 7:00 AM</span>
                </div>
                <button
                  onClick={() => setScheduleEnabled(!scheduleEnabled)}
                  className={`w-10 h-5 rounded-full transition-colors ${
                    scheduleEnabled ? 'bg-verd' : 'bg-ink-600'
                  }`}
                >
                  <motion.div
                    className="w-4 h-4 bg-white rounded-full shadow"
                    animate={{ x: scheduleEnabled ? 20 : 2 }}
                  />
                </button>
              </div>
              <p className="text-cream-muted text-xs">
                {scheduleEnabled
                  ? 'Daily brief will be emailed to ops@company.com'
                  : 'Enable to receive automated daily reports'}
              </p>
            </div>
          </Card>

          {/* Past Reports */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Recent Reports</CardTitle>
            </CardHeader>
            <div className="space-y-2">
              {PAST_REPORTS.map((report) => (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-2 bg-ink-800 rounded-md hover:bg-ink-700 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <FileText size={16} className="text-cream-muted" />
                    <div>
                      <p className="text-cream text-sm">{report.name}</p>
                      <p className="font-mono text-[9px] text-cream-muted">
                        {report.date} · {report.size}
                      </p>
                    </div>
                  </div>
                  <Download size={14} className="text-cream-muted" />
                </div>
              ))}
            </div>
          </Card>

          {/* Info */}
          <Card>
            <div className="text-center">
              <p className="label mb-2">Report Generation</p>
              <p className="text-cream-muted text-xs">
                Reports are generated using SAGE's latest analysis and include all
                reasoning traces for full transparency.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
