import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Plus,
  Calendar,
  Users,
  ArrowRight,
  Search,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-react';
import api from '../services/api';
import { Modal } from '../components/Modal';
import { Table, TableRow, TableCell, EmptyState } from '../components/Table';
import { formatIndianDate, getTodayInputFormat } from '../utils/dateUtils';
import { useAuth } from '../context/AuthContext';

export const AllProjects = () => {
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedClient, setSelectedClient] = useState('');
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects/all');
      if (res.data.success) {
        setProjects(res.data.projects);
      }
    } catch (err) {
      console.error('Error fetching all projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      if (res.data.success) {
        setEmployees(res.data.employees.filter((e) => e.isActive));
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  useEffect(() => {
    sessionStorage.setItem('lastProjectSection', '/all-projects');
    fetchProjects();
    fetchEmployees();
  }, []);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectName.trim()) {
      setFormError('Please enter a project name');
      return;
    }
    setFormError('');
    setSubmitting(true);

    try {
      const res = await api.post('/projects', {
        projectName: projectName.trim(),
        endDate: endDate ? endDate : null,
        projectClient: selectedClient || null,
        members: selectedEmployees,
      });

      if (res.data.success) {
        setIsAddModalOpen(false);
        setProjectName('');
        setEndDate('');
        setSelectedClient('');
        setSelectedEmployees([]);
        fetchProjects();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Error creating project');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleEmployeeSelection = (empId) => {
    setSelectedEmployees((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  const clientUsers = employees.filter((emp) => emp.role === 'New Client');
  const staffEmployees = employees.filter(
    (emp) => emp._id !== user?._id && emp.role !== 'New Client'
  );

  const filteredProjects = projects.filter((p) =>
    p.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.projectClient?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.projectOwner?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalTasksCount = filteredProjects.reduce(
    (acc, p) => acc + (p.stats?.totalTasks || 0),
    0
  );
  const totalCompletedTasks = filteredProjects.reduce(
    (acc, p) => acc + (p.stats?.completedTasks || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">All Company Projects</h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#15803d] text-white">
              {projects.length} Total Projects
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Every project created in the company. All employees can browse and view project details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded flex items-center gap-1 transition-colors ${
                viewMode === 'table' ? 'bg-white shadow-2xs text-[#15803d] font-bold' : 'text-slate-500'
              }`}
              title="Table View"
            >
              <TableIcon className="w-4 h-4" />
              <span className="text-[11px]">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded flex items-center gap-1 transition-colors ${
                viewMode === 'cards' ? 'bg-white shadow-2xs text-[#15803d] font-bold' : 'text-slate-500'
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="text-[11px]">Cards</span>
            </button>
          </div>

          {/* Search */}
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {/* Add Project Button */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Project</span>
          </button>
        </div>
      </div>

      {/* Projects Display: Table or Cards */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading all company projects...</div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title="No Projects Found"
          description={searchTerm ? 'No projects match your search.' : 'Get started by creating the first project.'}
          action={
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-3.5 py-2 bg-[#15803d] text-white text-xs font-semibold rounded-lg hover:bg-[#166534]"
            >
              Create Project
            </button>
          }
        />
      ) : viewMode === 'table' ? (
        /* EXACT TENDER ERP FORMAT TABLE */
        <Table
          headers={[
            'Project Name',
            'Project Client',
            'Start & End Date',
            'Team Members',
            'Task Progress',
            'Action',
          ]}
          totalRow={
            <>
              <td className="border border-black px-3 py-2 text-center font-bold text-black bg-[#fee8c8]">
                TOTAL
              </td>
              <td colSpan={4} className="border border-black px-3 py-2 font-bold text-black text-left bg-[#fee8c8]">
                {filteredProjects.length} Projects | {totalTasksCount} Total Tasks ({totalCompletedTasks} Completed)
              </td>
              <td className="border border-black px-3 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
              <td className="border border-black px-3 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
            </>
          }
        >
          {filteredProjects.map((p, index) => {
            const stats = p.stats || {
              totalTasks: 0,
              completedTasks: 0,
              progressPercent: 0,
            };
            const isUserOwner = p.projectOwner?._id === user?._id;
            const isUserMember = p.members?.some((m) => m._id === user?._id);

            return (
              <TableRow key={p._id} index={index}>
                {/* S.No */}
                <TableCell align="center" isBold className="w-14">
                  {index + 1}
                </TableCell>

                {/* Project Name */}
                <TableCell align="left" isBold>
                  <div className="flex items-center gap-2">
                    <span
                      onClick={() => navigate(`/projects/${p._id}`, { state: { from: '/all-projects' } })}
                      className="cursor-pointer hover:underline text-black hover:text-[#15803d]"
                    >
                      {p.projectName}
                    </span>
                    {isUserOwner ? (
                      <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-200 text-emerald-900 border border-emerald-400">
                        Owner
                      </span>
                    ) : isUserMember ? (
                      <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-200 text-slate-800 border border-slate-300">
                        Member
                      </span>
                    ) : null}
                  </div>
                </TableCell>

                {/* Project Client */}
                <TableCell align="left">
                  <span className="font-semibold">
                    {p.projectClient?.name || p.projectOwner?.name || 'Unassigned'}
                  </span>
                  {(p.projectClient?.role || p.projectOwner?.designation || p.projectOwner?.role) && (
                    <span className="block text-[11px] text-slate-600 font-normal">
                      {p.projectClient?.name
                        ? p.projectClient?.role || 'Client'
                        : p.projectOwner?.designation || p.projectOwner?.role}
                    </span>
                  )}
                </TableCell>

                {/* Start & End Date */}
                <TableCell align="center" nowrap>
                  <div className="font-semibold text-black">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                    {formatIndianDate(p.startDate)}
                  </div>
                  <div className="text-[11px] text-slate-800 font-medium mt-0.5">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">End:</span>
                    {p.endDate ? (
                      <span className="font-semibold text-black">{formatIndianDate(p.endDate)}</span>
                    ) : (
                      <span className="text-rose-600 font-bold">No Deadline</span>
                    )}
                  </div>
                  {p.deadlineExtensionCount > 0 && (
                    <span
                      className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300"
                      title={`Deadline extended ${p.deadlineExtensionCount} time(s)`}
                    >
                      Ext: {p.deadlineExtensionCount}x
                    </span>
                  )}
                </TableCell>

                {/* Team Members */}
                <TableCell align="center">
                  <div className="flex items-center justify-center gap-1">
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {p.members?.slice(0, 4).map((m) => (
                        <div
                          key={m._id}
                          className="w-6 h-6 rounded-full bg-[#0a332d] text-white flex items-center justify-center text-[10px] font-bold border border-black"
                          title={`${m.name} (${m.designation})`}
                        >
                          {m.name[0]}
                        </div>
                      ))}
                    </div>
                    {p.members?.length > 4 && (
                      <span className="text-[11px] text-black font-bold">
                        +{p.members.length - 4}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Task Progress */}
                <TableCell align="center" className="w-44">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span>{stats.completedTasks}/{stats.totalTasks}</span>
                      <span className="text-[#15803d]">{stats.progressPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-300 rounded-full h-2 overflow-hidden border border-black/40">
                      <div
                        className="bg-[#15803d] h-2 rounded-full"
                        style={{ width: `${stats.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </TableCell>

                {/* Action */}
                <TableCell align="center" nowrap className="w-32">
                  <button
                    type="button"
                    onClick={() => navigate(`/projects/${p._id}`, { state: { from: '/all-projects' } })}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition-colors shadow-2xs border border-black whitespace-nowrap"
                  >
                    <span>Task Manage</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </TableCell>
              </TableRow>
            );
          })}
        </Table>
      ) : (
        /* CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((p) => {
            const stats = p.stats || {
              totalTasks: 0,
              completedTasks: 0,
              progressPercent: 0,
            };

            const isUserOwner = p.projectOwner?._id === user?._id;
            const isUserMember = p.members?.some((m) => m._id === user?._id);

            return (
              <div
                key={p._id}
                onClick={() => navigate(`/projects/${p._id}`, { state: { from: '/all-projects' } })}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-1">
                      {p.projectName}
                    </h3>
                    {isUserOwner ? (
                      <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Owner
                      </span>
                    ) : isUserMember ? (
                      <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        Member
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    Client:{' '}
                    <span className="font-medium text-slate-700">
                      {p.projectClient?.name || p.projectOwner?.name || 'Unassigned'}
                    </span>
                  </p>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2.5">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Start: {formatIndianDate(p.startDate)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>End: {formatIndianDate(p.endDate)}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {p.members?.slice(0, 4).map((m) => (
                        <div
                          key={m._id}
                          className="w-6 h-6 rounded-full bg-[#0a332d] text-white flex items-center justify-center text-[10px] font-bold border-2 border-white shadow-2xs"
                          title={`${m.name} (${m.designation})`}
                        >
                          {m.name[0]}
                        </div>
                      ))}
                    </div>
                    {p.members?.length > 4 && (
                      <span className="text-[11px] text-slate-400 font-medium">
                        +{p.members.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 font-medium">Task Progress</span>
                    <span className="font-bold text-[#15803d]">{stats.progressPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-[#15803d] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${stats.progressPercent}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{stats.completedTasks} of {stats.totalTasks} completed</span>
                    <span className="text-[#15803d] font-semibold flex items-center gap-0.5">
                      Open Project <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Project Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Create New Project"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateProject}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {formError}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Project Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Website Overhaul 2026"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600 text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Start Date <span className="text-slate-400 font-normal">(Automatically set to current date)</span>
            </label>
            <input
              type="text"
              readOnly
              value={formatIndianDate(new Date()) + ' (Today)'}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 text-xs cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              End Date <span className="text-slate-400 font-normal">(Optional; can be set or updated later)</span>
            </label>
            <input
              type="date"
              value={endDate}
              min={getTodayInputFormat()}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600 text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Project Client
            </label>
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600 text-xs text-slate-800 bg-white"
            >
              <option value="">-- Select Project Client --</option>
              {clientUsers.map((client) => (
                <option key={client._id} value={client._id}>
                  {client.name}{client.phone ? ` (${client.phone})` : ''}
                </option>
              ))}
            </select>
            {clientUsers.length === 0 && (
              <p className="mt-1 text-[11px] text-amber-700">
                No client accounts found. Add a user with role &quot;New Client&quot; in Office Employee List.
              </p>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Add Employees to Project
            </label>
            <p className="text-[11px] text-slate-400 mb-2">
              Select team members who will participate in this project:
            </p>
            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1 bg-slate-50/50">
              {staffEmployees.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-2 text-center">
                  No other employees available.
                </p>
              ) : (
                staffEmployees.map((emp) => {
                  const isSelected = selectedEmployees.includes(emp._id);
                  return (
                    <div
                      key={emp._id}
                      onClick={() => toggleEmployeeSelection(emp._id)}
                      className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-emerald-50 border border-emerald-300 text-emerald-900'
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-xs">{emp.name}</p>
                        <p className="text-[10px] text-slate-400">{emp.designation || emp.role}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded text-[#15803d] focus:ring-emerald-500 h-4 w-4"
                      />
                    </div>
                  );
                })
              )}
            </div>
            {selectedEmployees.length > 0 && (
              <p className="mt-1 text-[11px] text-[#15803d] font-semibold">
                {selectedEmployees.length} employee(s) selected
              </p>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
};
