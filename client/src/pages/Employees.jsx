import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Edit2,
  CheckCircle,
  XCircle,
  Mail,
  Phone,
  Briefcase,
  Search,
} from 'lucide-react';
import api from '../services/api';
import { Table, TableRow, TableCell, EmptyState } from '../components/Table';
import { Modal } from '../components/Modal';
import { RoleBadge, AccountStatusBadge } from '../components/Badge';
import { formatIndianDate } from '../utils/dateUtils';
import { useAuth } from '../context/AuthContext';

export const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  // Form states for Add Employee
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    designation: '',
    role: 'Employee',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { user, isAdmin } = useAuth();

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      if (res.data.success) {
        setEmployees(res.data.employees);
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await api.post('/employees', formData);
      if (res.data.success) {
        setIsAddModalOpen(false);
        setFormData({
          name: '',
          email: '',
          password: '',
          phone: '',
          designation: '',
          role: 'Employee',
        });
        fetchEmployees();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Error creating employee');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditEmployee = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await api.put(`/employees/${editingEmployee._id}`, {
        name: editingEmployee.name,
        phone: editingEmployee.phone,
        designation: editingEmployee.designation,
        role: editingEmployee.role,
        password: editingEmployee.password || undefined,
      });

      if (res.data.success) {
        setIsEditModalOpen(false);
        setEditingEmployee(null);
        fetchEmployees();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Error updating employee');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (emp) => {
    const confirmMsg = emp.isActive
      ? `Are you sure you want to deactivate ${emp.name}'s account?`
      : `Activate ${emp.name}'s account?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await api.patch(`/employees/${emp._id}/status`, {
        isActive: !emp.isActive,
      });
      if (res.data.success) {
        fetchEmployees();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error changing status');
    }
  };

  const openEditModal = (emp) => {
    setEditingEmployee({
      _id: emp._id,
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      designation: emp.designation,
      role: emp.role,
      password: '',
    });
    setFormError('');
    setIsEditModalOpen(true);
  };

  const filteredEmployees = employees.filter((emp) =>
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.designation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">Office Employee List</h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#15803d] text-white">
              {employees.length} Staff
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Company team members, roles, designations, and account status.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {/* Admin Add Employee Button */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Employee</span>
            </button>
          )}
        </div>
      </div>

      {/* Employees Table */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading directory...</div>
      ) : filteredEmployees.length === 0 ? (
        <EmptyState
          title="No Employees Found"
          description={searchTerm ? 'No employees matched your search.' : 'No employee records exist.'}
        />
      ) : (
        /* EXACT TENDER ERP FORMAT TABLE */
        <Table
          headers={[
            'Employee Name',
            'Email Address',
            'Phone Number',
            'Designation',
            'Role',
            'Account Status',
            ...(isAdmin ? ['Admin Actions'] : []),
          ]}
          totalRow={
            <>
              <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                TOTAL
              </td>
              <td
                colSpan={isAdmin ? 6 : 5}
                className="border border-black px-3 py-2 font-bold text-black text-left bg-[#fee8c8]"
              >
                {filteredEmployees.length} Staff Members |{' '}
                {filteredEmployees.filter((e) => e.isActive).length} Active |{' '}
                {filteredEmployees.filter((e) => !e.isActive).length} Inactive
              </td>
              {isAdmin && (
                <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                  -
                </td>
              )}
              <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
            </>
          }
        >
          {filteredEmployees.map((emp, index) => (
            <TableRow key={emp._id} index={index}>
              <TableCell align="center" isBold className="w-14">
                {index + 1}
              </TableCell>

              <TableCell align="left" isBold>
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-[#0a332d] text-white flex items-center justify-center text-[11px] font-bold shrink-0 border border-black">
                    {emp.name[0]}
                  </div>
                  <span className="text-black font-bold">{emp.name}</span>
                </div>
              </TableCell>

              <TableCell align="left">
                <span className="text-black font-mono text-xs">{emp.email}</span>
              </TableCell>

              <TableCell align="center" nowrap isDanger={!emp.phone}>
                <span className="font-mono text-xs">{emp.phone || 'No Phone'}</span>
              </TableCell>

              <TableCell align="left">
                <span className="text-black font-medium">{emp.designation}</span>
              </TableCell>

              <TableCell align="center" nowrap>
                <RoleBadge role={emp.role} />
              </TableCell>

              <TableCell align="center" nowrap>
                <AccountStatusBadge isActive={emp.isActive} />
              </TableCell>

              {isAdmin && (
                <TableCell align="center" nowrap className="w-24">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(emp)}
                      className="p-1 rounded text-black bg-white hover:bg-slate-100 transition-colors border border-black shadow-2xs"
                      title="Edit employee details"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={user?._id === emp._id}
                      onClick={() => handleToggleStatus(emp)}
                      className={`p-1 rounded transition-colors border shadow-2xs ${
                        emp.isActive
                          ? 'border-black text-rose-600 bg-white hover:bg-rose-50'
                          : 'border-black text-emerald-700 bg-white hover:bg-emerald-50'
                      } ${user?._id === emp._id ? 'opacity-30 cursor-not-allowed' : ''}`}
                      title={emp.isActive ? 'Deactivate account' : 'Activate account'}
                    >
                      {emp.isActive ? (
                        <XCircle className="w-4 h-4" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </Table>
      )}

      {/* MODAL: Add Employee (Admin only) */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Employee"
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
              onClick={handleAddEmployee}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Add Employee'}
            </button>
          </>
        }
      >
        <form onSubmit={handleAddEmployee} className="space-y-3.5 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Rahul Sharma"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="rahul@office.com"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Initial Password <span className="text-rose-500">*</span>
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="At least 6 characters"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Phone Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+91 98765 00000"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Designation <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.designation}
              onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
              placeholder="e.g. Frontend Developer"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Role</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
            >
              <option value="Employee">Employee</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* MODAL: Edit Employee (Admin only) */}
      {editingEmployee && (
        <Modal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          title={`Edit Employee: ${editingEmployee.name}`}
          maxWidth="max-w-md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEditEmployee}
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg shadow-xs transition-colors disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          }
        >
          <form onSubmit={handleEditEmployee} className="space-y-3.5 text-xs">
            {formError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                {formError}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editingEmployee.name}
                onChange={(e) =>
                  setEditingEmployee({ ...editingEmployee, name: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                required
                value={editingEmployee.phone}
                onChange={(e) =>
                  setEditingEmployee({ ...editingEmployee, phone: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Designation</label>
              <input
                type="text"
                required
                value={editingEmployee.designation}
                onChange={(e) =>
                  setEditingEmployee({ ...editingEmployee, designation: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={editingEmployee.role}
                onChange={(e) =>
                  setEditingEmployee({ ...editingEmployee, role: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
              >
                <option value="Employee">Employee</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Reset Password <span className="text-slate-400 font-normal">(Leave blank to keep current)</span>
              </label>
              <input
                type="password"
                placeholder="New password (optional)"
                value={editingEmployee.password}
                onChange={(e) =>
                  setEditingEmployee({ ...editingEmployee, password: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-600"
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
