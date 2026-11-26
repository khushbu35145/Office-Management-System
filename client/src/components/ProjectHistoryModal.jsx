import React from 'react';
import { Modal } from './Modal';
import { formatIndianDate, formatIndianTimeOnly, formatRemainingTime } from '../utils/dateUtils';
import { Clock, ClockAlert, User, Calendar, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';

export const ProjectHistoryModal = ({ isOpen, onClose, project }) => {
  if (!project) return null;

  const remaining = formatRemainingTime(project.endDate, null);
  const historyList = project.deadlineHistory || [];
  const extensionCount = project.deadlineExtensionCount || 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Project Deadline & History Timeline: ${project.projectName}`}
      maxWidth="max-w-2xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          Close
        </button>
      }
    >
      <div className="space-y-5">
        {/* Top Summary Card */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-amber-50 via-orange-50/40 to-slate-50 border-2 border-amber-300 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#063832] text-white uppercase tracking-wider">
                  Project Timeline
                </span>
                <h4 className="text-base font-black text-slate-900">{project.projectName}</h4>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>Project Owner:</span>
                <strong className="text-slate-800">
                  {project.projectOwner?.name || 'Assigned Lead'}
                  {project.projectOwner?.designation && ` (${project.projectOwner.designation})`}
                </strong>
              </p>
            </div>

            {/* Total Extensions Badge */}
            <div className="bg-white border-2 border-amber-400 px-3.5 py-1.5 rounded-lg shadow-xs shrink-0 text-right sm:text-center">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-700 flex items-center gap-1 justify-end sm:justify-center">
                <ClockAlert className="w-3.5 h-3.5 text-amber-600" />
                <span>Deadline Extended</span>
              </div>
              <div className="text-sm font-black text-amber-900 mt-0.5">
                {extensionCount} {extensionCount === 1 ? 'Time' : 'Times'}
              </div>
            </div>
          </div>

          {/* Current Schedule & Remaining Time bar */}
          <div className="mt-3 pt-3 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>
                Duration:{' '}
                <strong className="text-slate-900">{formatIndianDate(project.startDate)}</strong>
                {' '}&rarr;{' '}
                <strong className="text-slate-900">{formatIndianDate(project.endDate)}</strong>
              </span>
            </div>

            {/* Remaining / Overdue badge */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Remaining Time:</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  remaining.isOverdue
                    ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}
              >
                {remaining.isOverdue ? (
                  <ClockAlert className="w-3.5 h-3.5 text-rose-600" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>{remaining.formatted}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Timeline Section */}
        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>Deadline Extension History Timeline ({historyList.length})</span>
          </h5>

          {historyList.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
              <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">No deadline extensions recorded.</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                This project is operating on its original deadline of{' '}
                <strong>{formatIndianDate(project.endDate)}</strong> with 0 time extensions.
              </p>
            </div>
          ) : (
            <div className="relative border-l-2 border-amber-300 ml-4 space-y-5 py-1">
              {/* Reverse order to show newest extensions first */}
              {[...historyList].reverse().map((item, idx) => {
                const stepNumber = historyList.length - idx;
                return (
                  <div key={idx} className="relative pl-6">
                    {/* Timeline bullet */}
                    <span
                      className={`absolute -left-2.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white border-2 shadow-xs ${
                        item.wasOverdue
                          ? 'border-rose-500 text-rose-600'
                          : 'border-amber-500 text-amber-600'
                      }`}
                    >
                      <ClockAlert className="w-3 h-3" />
                    </span>

                    <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
                      {/* Step Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.wasOverdue
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                          >
                            Extension #{stepNumber}
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            Deadline Extended
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono">
                          {formatIndianDate(item.extendedAt)} at {formatIndianTimeOnly(item.extendedAt)}
                        </span>
                      </div>

                      {/* Extended by & Overdue Status */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>Extended By:</span>
                          <strong className="text-slate-900">
                            {item.extendedBy?.name || 'Authorized Member'}
                            {item.extendedBy?.designation && (
                              <span className="text-[11px] text-slate-500 font-normal">
                                {' '}({item.extendedBy.designation})
                              </span>
                            )}
                          </strong>
                        </div>

                        {item.wasOverdue ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            <span>Time Exceeded before extension</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>Extended before deadline expired</span>
                          </span>
                        )}
                      </div>

                      {/* Date Shift Box */}
                      <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">
                            Previous Deadline
                          </span>
                          <span className="font-bold text-slate-700 font-mono">
                            {item.oldEndDate ? formatIndianDate(item.oldEndDate) : 'Initial'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-amber-700 font-bold px-2">
                          <ArrowRight className="w-4 h-4" />
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-emerald-700 block">
                            New Deadline
                          </span>
                          <span className="font-bold text-[#15803d] font-mono text-sm">
                            {item.newEndDate ? formatIndianDate(item.newEndDate) : '-'}
                          </span>
                        </div>
                      </div>

                      {/* Extension Reason */}
                      {item.reason && (
                        <div className="mt-2 text-xs text-slate-600 bg-amber-50/60 p-2 rounded border border-amber-200/60">
                          <span className="font-bold text-slate-700">Reason:</span> {item.reason}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Initial Project Creation Event at Bottom */}
              <div className="relative pl-6">
                <span className="absolute -left-2.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white border-2 border-emerald-500 text-emerald-600 shadow-xs">
                  <ShieldCheck className="w-3 h-3" />
                </span>
                <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Project Started & Initial Deadline Set</span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {formatIndianDate(project.createdAt || project.startDate)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Initial duration set from <strong>{formatIndianDate(project.startDate)}</strong> to{' '}
                    <strong>{formatIndianDate(project.deadlineHistory?.[0]?.oldEndDate || project.endDate)}</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
