import { Button, Input, TBody, TD, TH, THead, TR, Table } from '../design-system/components';
import React from 'react';
import { AlertTriangle, Info, ShieldAlert, Clock, Filter, Search } from 'lucide-react';
import { REVERSE_DEGRADE_EVENT } from './reverseFlowSettings';

const AlarmManagementPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-ds-display font-semibold text-ds-text-primary">报警管理</h2>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ds-text-tertiary" />
            <Input 
              type="text" 
              placeholder="搜索报警源或内容..." 
              size="lg" wrapperClassName="w-64" className="!pl-9"
            />
          </div>
          <Button variant="tertiary" size="lg" className="flex items-center gap-2">
            <Filter className="w-4 h-4" /> 筛选
          </Button>
        </div>
      </div>

      <div className="apple-card border border-slate-100 overflow-hidden">
        <Table className="w-full text-left border-collapse">
          <THead>
            <TR className="bg-ds-subtle border-b border-slate-100 text-ds-h3 text-ds-text-secondary">
              <TH className="font-medium">级别</TH>
              <TH className="font-medium">报警源</TH>
              <TH className="font-medium">报警内容</TH>
              <TH className="font-medium">发生时间</TH>
              <TH className="font-medium">状态</TH>
              <TH className="font-medium text-right">操作</TH>
            </TR>
          </THead>
          <TBody className="text-ds-h3">
            <TR className="border-b border-slate-50 hover:bg-ds-subtle transition-colors">
              <TD>
                <div className="flex items-center gap-2 text-ds-danger-text bg-ds-danger-soft w-fit px-2.5 py-1 rounded-ds-block">
                  <ShieldAlert className="w-4 h-4" />
                  <span className="font-semibold text-ds-secondary">严重</span>
                </div>
              </TD>
              <TD className="font-medium text-ds-text-primary">储能变流器 #1</TD>
              <TD className="text-ds-text-secondary">直流侧过压保护触发</TD>
              <TD className="text-ds-text-secondary flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> 14:25:33</TD>
              <TD><span className="w-2 h-2 rounded-ds-pill bg-ds-danger inline-block mr-2"></span>未处理</TD>
              <TD className="text-right">
                <button className="text-ds-primary-text hover:text-ds-primary-text font-medium">处理</button>
              </TD>
            </TR>
            <TR className="border-b border-slate-50 hover:bg-ds-subtle transition-colors">
              <TD>
                <div className="flex items-center gap-2 text-amber-500 bg-ds-warning-soft w-fit px-2.5 py-1 rounded-ds-block">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-semibold text-ds-secondary">警告</span>
                </div>
              </TD>
              <TD className="font-medium text-ds-text-primary">光伏逆变器 #1</TD>
              <TD className="text-ds-text-secondary">温度预警 65°C</TD>
              <TD className="text-ds-text-secondary flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> 14:23:10</TD>
              <TD><span className="w-2 h-2 rounded-ds-pill bg-ds-danger inline-block mr-2"></span>未处理</TD>
              <TD className="text-right">
                <button className="text-ds-primary-text hover:text-ds-primary-text font-medium">处理</button>
              </TD>
            </TR>
            <TR className="border-b border-slate-50 hover:bg-ds-subtle transition-colors">
              <TD>
                <div className="flex items-center gap-2 text-ds-info-text bg-ds-info-soft w-fit px-2.5 py-1 rounded-ds-block">
                  <Info className="w-4 h-4" />
                  <span className="font-semibold text-ds-secondary">提示</span>
                </div>
              </TD>
              <TD className="font-medium text-ds-text-primary">储能电池组 #2</TD>
              <TD className="text-ds-text-secondary">SOC不平衡 3%</TD>
              <TD className="text-ds-text-secondary flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> 13:45:00</TD>
              <TD><span className="w-2 h-2 rounded-ds-pill bg-ds-border-2 inline-block mr-2"></span>已确认</TD>
              <TD className="text-right">
                <button className="text-ds-text-tertiary hover:text-ds-text-secondary font-medium">详情</button>
              </TD>
            </TR>

            {/* 单相防逆流降级：BR-15 监测型告警，只提示不联动其他调控；BR-16 数据恢复自动切回 */}
            <TR className="border-b border-slate-50 hover:bg-ds-subtle transition-colors bg-amber-50/20">
              <TD>
                <div className="flex items-center gap-2 text-amber-500 bg-ds-warning-soft w-fit px-2.5 py-1 rounded-ds-block">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-semibold text-ds-secondary">警告</span>
                </div>
              </TD>
              <TD className="font-medium text-ds-text-primary">
                {REVERSE_DEGRADE_EVENT.source}
                <div className="text-ds-caption text-ds-text-tertiary font-normal mt-0.5">防逆流 · 单相模式</div>
              </TD>
              <TD className="text-ds-text-secondary">
                单相防逆流降级执行：{REVERSE_DEGRADE_EVENT.reason}，已临时按总功率防逆流调控
                <div className="text-ds-caption text-ds-text-tertiary mt-0.5">
                  数据恢复后已自动切回单相防逆流，切换平滑无功率突变
                </div>
              </TD>
              <TD className="text-ds-text-secondary">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {REVERSE_DEGRADE_EVENT.at.slice(5)}
                </div>
                <div className="text-ds-caption text-ds-text-tertiary mt-0.5 pl-5">
                  持续 {REVERSE_DEGRADE_EVENT.duration}
                </div>
              </TD>
              <TD>
                <div className="flex items-center gap-2 text-ds-primary-text">
                  <span className="w-2 h-2 rounded-ds-pill bg-ds-primary inline-block"></span>已恢复
                </div>
                <div className="text-ds-caption text-ds-text-tertiary mt-0.5 pl-4">
                  {REVERSE_DEGRADE_EVENT.recoveredAt.slice(11, 16)}
                </div>
              </TD>
              <TD className="text-right">
                <button className="text-ds-text-tertiary hover:text-ds-text-secondary font-medium">详情</button>
              </TD>
            </TR>
          </TBody>
        </Table>
      </div>
    </div>
  );
};

export default AlarmManagementPage;
