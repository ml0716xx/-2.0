import { Button } from '../design-system/components';

import React from 'react';
import { AlertCircle, ChevronRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AlarmItem } from '../types';

interface AlarmPanelProps {
  alarms: AlarmItem[];
}

const AlarmPanel: React.FC<AlarmPanelProps> = ({ alarms }) => {
  return (
    <div className="apple-card p-4 flex flex-col flex-1 border border-slate-100">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-ds-h3 font-medium text-ds-text-secondary flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-ds-text-tertiary" />
          系统消息
        </h2>
        <Button variant="ghost" size="sm" className="flex items-center">
          查看全部 <ChevronRight className="w-3 h-3" />
        </Button>
      </div>

      <div className="space-y-2">
        {alarms.map((alarm) => (
          <div key={alarm.id} className="p-2.5 rounded-ds-block bg-ds-subtle border border-slate-100 hover:bg-ds-subtle transition-colors cursor-pointer">
            <div className="flex items-start gap-2.5">
              {alarm.level === 'warning' ? 
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" /> : 
                <CheckCircle2 className="w-3.5 h-3.5 text-ds-info-text mt-0.5 shrink-0" />
              }
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-ds-secondary font-medium text-ds-text-primary truncate">{alarm.source}</span>
                  <span className="text-ds-caption text-ds-text-tertiary shrink-0">{alarm.timestamp}</span>
                </div>
                <div className="text-ds-caption text-ds-text-secondary truncate">{alarm.message}</div>
              </div>
            </div>
          </div>
        ))}
        {alarms.length === 0 && (
          <div className="flex flex-col items-center justify-center py-6 opacity-40">
            <CheckCircle2 className="w-8 h-8 text-ds-text-tertiary mb-2" />
            <span className="text-ds-secondary text-ds-text-secondary">当前无告警信息</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default AlarmPanel;
