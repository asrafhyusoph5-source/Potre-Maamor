import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CheckSquare,
  Download,
  KeyRound,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { auth, db, getSecondaryAuth } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  ALL_PERMISSION_KEYS,
  PERMISSION_PRESETS,
  buildPermissionsObject,
  exportToCsv,
  formatFirestoreError,
  logAdminActivity,
} from '../../lib/adminUtils';
import {
  ActivityLog,
  StaffPermissionKey,
  StaffPermissions,
  UserProfile,
  UserRole,
} from '../../types/heritage';

export const AdminStaffView: React.FC<{
  customers: UserProfile[];
  onRefreshAll: () => Promise<void>;
}> = ({ customers, onRefreshAll }) => {
  const { user, profile } = useAuth();
  const { showToast, confirm } = useToast();

  const [team, setTeam] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add Team Member Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'staff' as 'staff' | 'admin',
    tempPassword: '',
    permissions: buildPermissionsObject(['messages']),
  });

  // Promote Customer Modal
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [custQuery, setCustQuery] = useState('');
  const [selectedCust, setSelectedCust] = useState<UserProfile | null>(null);
  const [promoteRole, setPromoteRole] = useState<'staff' | 'admin'>('staff');
  const [promotePerms, setPromotePerms] = useState<StaffPermissions>(
    buildPermissionsObject(['messages'])
  );

  // Edit Permissions Modal
  const [editingMember, setEditingMember] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('staff');
  const [editPerms, setEditPerms] = useState<StaffPermissions>({});

  const loadTeam = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'users'), where('role', 'in', ['admin', 'staff']))
      );
      const list = snap.docs.map((d) => ({
        uid: d.id,
        ...(d.data() as Omit<UserProfile, 'uid'>),
      }));
      list.sort((a, b) => {
        if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
        return (a.name || '').localeCompare(b.name || '');
      });
      setTeam(list);
    } catch (err) {
      showToast(formatFirestoreError(err, 'load team members'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const activeAdminsCount = useMemo(
    () => team.filter((m) => m.role === 'admin' && m.active !== false).length,
    [team]
  );

  const togglePermKey = (
    perms: StaffPermissions,
    key: StaffPermissionKey
  ): StaffPermissions => ({
    ...perms,
    [key]: !perms[key],
  });

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newMember.email.trim();
    if (!email || !newMember.name.trim()) return;

    setSaving(true);
    const secondary = getSecondaryAuth();
    const password =
      newMember.tempPassword.trim().length >= 6
        ? newMember.tempPassword.trim()
        : `PM#${Math.random().toString(36).slice(2, 10)}!9`;

    try {
      const cred = await createUserWithEmailAndPassword(secondary, email, password);
      await setDoc(doc(db, 'users', cred.user.uid), {
        name: newMember.name.trim(),
        email,
        phone: newMember.phone.trim(),
        role: newMember.role,
        active: true,
        permissions: newMember.role === 'admin' ? buildPermissionsObject(ALL_PERMISSION_KEYS.map((k) => k.key)) : newMember.permissions,
        address: '',
        wishlist: [],
        createdAt: new Date().toISOString(),
        createdBy: user?.uid || '',
      });

      // Trigger password reset link so the new team member can set their own password
      try {
        await sendPasswordResetEmail(secondary, email);
      } catch {
        // Non-blocking if email rate-limited
      }
      await signOut(secondary);

      await logAdminActivity(
        profile?.email || 'admin',
        `Added ${newMember.role === 'admin' ? 'Admin' : 'Staff'} Member`,
        email,
        profile?.name
      );
      setAddOpen(false);
      setNewMember({
        name: '',
        email: '',
        phone: '',
        role: 'staff',
        tempPassword: '',
        permissions: buildPermissionsObject(['messages']),
      });
      await loadTeam();
      showToast(`${email} added. A password setup email has been sent.`, 'success');
    } catch (err) {
      try {
        await signOut(secondary);
      } catch {
        // ignore
      }
      showToast(formatFirestoreError(err, 'create team member'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const matchingCustomers = useMemo(() => {
    const q = custQuery.trim().toLowerCase();
    if (!q) return customers.slice(0, 8);
    return customers
      .filter((c) => c.email.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [custQuery, customers]);

  const handlePromoteCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCust) return;

    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', selectedCust.uid), {
        role: promoteRole,
        active: true,
        permissions:
          promoteRole === 'admin'
            ? buildPermissionsObject(ALL_PERMISSION_KEYS.map((k) => k.key))
            : promotePerms,
      });
      await logAdminActivity(
        profile?.email || 'admin',
        `Promoted Customer to ${promoteRole}`,
        selectedCust.email,
        profile?.name
      );
      setPromoteOpen(false);
      setSelectedCust(null);
      setCustQuery('');
      await Promise.all([loadTeam(), onRefreshAll()]);
      showToast(`${selectedCust.name} promoted to ${promoteRole}.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'promote customer'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (member: UserProfile) => {
    setEditingMember(member);
    setEditRole(member.role);
    setEditPerms(member.permissions || {});
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    if (editingMember.uid === user?.uid && editRole !== 'admin') {
      showToast('You cannot demote your own Admin account.', 'error');
      return;
    }
    if (editingMember.role === 'admin' && editRole !== 'admin' && activeAdminsCount <= 1) {
      showToast('At least one active Admin must remain.', 'error');
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', editingMember.uid), {
        role: editRole,
        permissions:
          editRole === 'admin'
            ? buildPermissionsObject(ALL_PERMISSION_KEYS.map((k) => k.key))
            : editPerms,
      });
      await logAdminActivity(
        profile?.email || 'admin',
        'Updated Staff Role & Permissions',
        `${editingMember.email} (${editRole})`,
        profile?.name
      );
      setEditingMember(null);
      await Promise.all([loadTeam(), onRefreshAll()]);
      showToast('Team member updated.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'update team permissions'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member: UserProfile) => {
    const currentlyActive = member.active !== false;
    if (member.uid === user?.uid && currentlyActive) {
      showToast('You cannot deactivate your own account.', 'error');
      return;
    }
    if (member.role === 'admin' && currentlyActive && activeAdminsCount <= 1) {
      showToast('Cannot deactivate the last active Admin.', 'error');
      return;
    }

    const ok = await confirm({
      title: currentlyActive ? 'Deactivate Team Member?' : 'Reactivate Team Member?',
      message: currentlyActive
        ? `${member.name} will be immediately blocked from logging into the Staff/Admin portal.`
        : `Restore portal access for ${member.name}?`,
      confirmLabel: currentlyActive ? 'Deactivate' : 'Reactivate',
      destructive: currentlyActive,
    });
    if (!ok) return;

    try {
      await updateDoc(doc(db, 'users', member.uid), { active: !currentlyActive });
      await logAdminActivity(
        profile?.email || 'admin',
        currentlyActive ? 'Deactivated Team Member' : 'Reactivated Team Member',
        member.email,
        profile?.name
      );
      await loadTeam();
      showToast(
        currentlyActive ? 'Account deactivated.' : 'Account reactivated.',
        'success'
      );
    } catch (err) {
      showToast(formatFirestoreError(err, 'toggle account active status'), 'error');
    }
  };

  const handleSendResetEmail = async (member: UserProfile) => {
    try {
      await sendPasswordResetEmail(auth, member.email);
      await logAdminActivity(
        profile?.email || 'admin',
        'Sent Password Reset Email',
        member.email,
        profile?.name
      );
      showToast(`Password reset email sent to ${member.email}.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'send password reset email'), 'error');
    }
  };

  const renderPermissionChecklist = (
    perms: StaffPermissions,
    onChange: (next: StaffPermissions) => void
  ) => (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {PERMISSION_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange(buildPermissionsObject(preset.keys))}
            className="px-2.5 py-1 rounded border border-[#D4A437]/50 text-[11px] font-medium hover:bg-[#D4A437]/20 cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ALL_PERMISSION_KEYS.map(({ key, label }) => (
          <label
            key={key}
            className="flex items-center gap-2 p-2 rounded border border-[#D4A437]/30 bg-white/60 dark:bg-[#1A0306]/60 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={Boolean(perms[key])}
              onChange={() => onChange(togglePermKey(perms, key))}
            />
            <span className="text-xs">{label}</span>
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
            Staff &amp; Role Management
          </h2>
          <p className="text-xs opacity-75">
            Create staff accounts, promote customers, and assign granular section permissions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPromoteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#D4A437] text-xs font-semibold hover:bg-[#8B0F1F]/5 cursor-pointer"
          >
            <UserCheck className="w-4 h-4 text-[#8B0F1F] dark:text-[#F2C96B]" />
            Promote Customer
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#F2C96B]" />
            Add Team Member
          </button>
        </div>
      </div>

      {/* Team Table */}
      <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-xs opacity-75">Loading team members...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#D4A437]/30 opacity-80">
                <th className="py-3 px-4">Team Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Permissions</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4A437]/20">
              {team.map((m) => {
                const isSelf = m.uid === user?.uid;
                const active = m.active !== false;
                const permKeys = ALL_PERMISSION_KEYS.filter((k) => m.permissions?.[k.key]);
                return (
                  <tr key={m.uid} className="hover:bg-[#8B0F1F]/5">
                    <td className="py-3 px-4">
                      <p className="font-semibold">
                        {m.name} {isSelf ? '(You)' : ''}
                      </p>
                      <p className="text-[11px] opacity-75">
                        {m.email} {m.phone ? `· ${m.phone}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          m.role === 'admin'
                            ? 'bg-[#8B0F1F] text-[#F2C96B]'
                            : 'bg-[#D4A437] text-[#2A070C]'
                        }`}
                      >
                        <Shield className="w-3 h-3" /> {m.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      {m.role === 'admin' ? (
                        <span className="opacity-80">Full Atelier &amp; System Access</span>
                      ) : permKeys.length === 0 ? (
                        <span className="text-[#8B0F1F] dark:text-[#F2C96B]">No sections granted</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {permKeys.map((k) => (
                            <span
                              key={k.key}
                              className="px-1.5 py-0.5 rounded bg-white/70 dark:bg-[#1A0306]/70 border border-[#D4A437]/25 text-[10px]"
                            >
                              {k.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          active ? 'bg-[#1E7F74] text-[#FBF4E4]' : 'bg-[#5C3A3F] text-[#FBF4E4]'
                        }`}
                      >
                        {active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4A437]/50 text-[11px] font-semibold cursor-pointer"
                      >
                        <CheckSquare className="w-3 h-3" /> Permissions
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendResetEmail(m)}
                        title="Send password reset email"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D4A437]/45 text-[11px] cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleToggleActive(m)}
                        title={active ? 'Deactivate' : 'Reactivate'}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] disabled:opacity-30 text-[11px] cursor-pointer"
                      >
                        {active ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Team Member Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Add team member"
        >
          <form
            onSubmit={handleAddMember}
            className="my-6 max-w-lg w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-2">
              <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                Add Team Member
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1 rounded hover:bg-[#8B0F1F]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Full Name</label>
                <input
                  required
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newMember.email}
                  onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Phone</label>
                <input
                  value={newMember.phone}
                  onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Role</label>
                <select
                  value={newMember.role}
                  onChange={(e) =>
                    setNewMember({ ...newMember, role: e.target.value as 'staff' | 'admin' })
                  }
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                >
                  <option value="staff">Staff (Scoped Permissions)</option>
                  <option value="admin">Admin (Full Access)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Temporary Password (optional — a reset link will also be sent)
              </label>
              <input
                type="password"
                minLength={6}
                value={newMember.tempPassword}
                onChange={(e) => setNewMember({ ...newMember, tempPassword: e.target.value })}
                placeholder="Min 6 chars or leave blank to auto-generate"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              />
            </div>

            {newMember.role === 'staff' && (
              <div className="pt-2 border-t border-[#D4A437]/25 space-y-2">
                <p className="font-semibold">Permissions &amp; Presets</p>
                {renderPermissionChecklist(newMember.permissions, (next) =>
                  setNewMember({ ...newMember, permissions: next })
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold border border-[#D4A437] cursor-pointer"
              >
                {saving ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Promote Customer Modal */}
      {promoteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Promote customer to team role"
        >
          <form
            onSubmit={handlePromoteCustomer}
            className="my-6 max-w-lg w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-2">
              <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                Promote Existing Customer
              </h3>
              <button
                type="button"
                onClick={() => setPromoteOpen(false)}
                className="p-1 rounded hover:bg-[#8B0F1F]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
              <input
                type="search"
                value={custQuery}
                onChange={(e) => setCustQuery(e.target.value)}
                placeholder="Search customer by email or name..."
                className="w-full pl-9 pr-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              />
            </div>

            <div className="max-h-40 overflow-y-auto rounded border border-[#D4A437]/30 divide-y divide-[#D4A437]/20">
              {matchingCustomers.length === 0 ? (
                <p className="p-3 opacity-75">No matching customers found.</p>
              ) : (
                matchingCustomers.map((c) => (
                  <button
                    key={c.uid}
                    type="button"
                    onClick={() => setSelectedCust(c)}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between cursor-pointer ${
                      selectedCust?.uid === c.uid
                        ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                        : 'hover:bg-[#8B0F1F]/10'
                    }`}
                  >
                    <span className="font-semibold">{c.name}</span>
                    <span className="opacity-80">{c.email}</span>
                  </button>
                ))
              )}
            </div>

            <div>
              <label className="block font-semibold mb-1">Assign Role</label>
              <select
                value={promoteRole}
                onChange={(e) => setPromoteRole(e.target.value as 'staff' | 'admin')}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {promoteRole === 'staff' && renderPermissionChecklist(promotePerms, setPromotePerms)}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPromoteOpen(false)}
                className="px-4 py-2 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !selectedCust}
                className="px-5 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold border border-[#D4A437] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Promoting...' : 'Confirm Promotion'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Permissions Modal */}
      {editingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Edit team member permissions"
        >
          <form
            onSubmit={handleSavePermissions}
            className="my-6 max-w-lg w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-2">
              <div>
                <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                  {editingMember.name}
                </h3>
                <p className="opacity-75">{editingMember.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 rounded hover:bg-[#8B0F1F]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-semibold mb-1">Role</label>
              <select
                value={editRole}
                disabled={editingMember.uid === user?.uid}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] disabled:opacity-60"
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
                <option value="customer">Customer (Revoke Staff Access)</option>
              </select>
              {editingMember.uid === user?.uid && (
                <p className="text-[11px] opacity-70 mt-1 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> Self-role modification is disabled.
                </p>
              )}
            </div>

            {editRole === 'staff' && renderPermissionChecklist(editPerms, setEditPerms)}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="px-4 py-2 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold border border-[#D4A437] cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Permissions'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdminActivityView: React.FC = () => {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [maxRows, setMaxRows] = useState(100);
  const [search, setSearch] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'activity'), orderBy('createdAt', 'desc'), limit(maxRows))
      );
      setLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) })));
    } catch (err) {
      showToast(formatFirestoreError(err, 'load activity logs'), 'error');
    } finally {
      setLoading(false);
    }
  }, [maxRows, showToast]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.target.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        (l.actorName || '').toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
            Team Activity Log
          </h2>
          <p className="text-xs opacity-75">
            Audit trail of Admin &amp; Staff actions across catalog, inventory, orders, and chat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by who, action, target..."
              className="w-full pl-9 pr-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'potre-maamor-activity-log.csv',
                ['Time', 'Actor Name', 'Actor Email', 'Action', 'Target'],
                filtered.map((l) => [
                  l.createdAt,
                  l.actorName || '',
                  l.actorEmail,
                  l.action,
                  l.target,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#D4A437] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
        {loading && logs.length === 0 ? (
          <div className="p-8 text-center text-xs opacity-75">Loading activity records...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs opacity-75">No activity recorded yet.</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#D4A437]/30 opacity-80">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Who</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4A437]/20">
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 tabular-nums whitespace-nowrap opacity-80">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-semibold">{log.actorName || log.actorEmail}</span>
                    {log.actorName && log.actorName !== log.actorEmail && (
                      <span className="block text-[10px] opacity-70">{log.actorEmail}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-4">{log.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {logs.length >= maxRows && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setMaxRows((n) => n + 100)}
            className="px-4 py-2 rounded border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
          >
            Load Older Activity
          </button>
        </div>
      )}
    </div>
  );
};
