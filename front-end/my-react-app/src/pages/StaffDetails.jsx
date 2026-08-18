import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function StaffDetails() {
  const [staffUsers, setStaffUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Approved'); // Approved (Active Staff) default
  const [selectedStaff, setSelectedStaff] = useState(null); // Staff details view modal
  const [editingStaff, setEditingStaff] = useState(null); // Staff editing modal
  const [editStatusMsg, setEditStatusMsg] = useState('');
  const [toastMessage, setToastMessage] = useState(null); // Success popup message
  const [confirmModal, setConfirmModal] = useState(null); // Verification popup box state
  const [roleFilter, setRoleFilter] = useState('All');
  const [placeFilter, setPlaceFilter] = useState('All');
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

  useEffect(() => {
    fetchStaffData();
  }, []);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const fetchStaffData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/`);
      if (response.ok) {
        setStaffUsers(await response.json());
      }
    } catch (err) {
      console.error('Error loading staff accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  // Open verification popup box for role change
  const requestRoleChange = (user, newRole) => {
    if (user.role === newRole) return;
    setConfirmModal({
      type: 'role',
      user: user,
      newValue: newRole,
      title: 'Confirm Role Reassignment',
      message: `Are you sure you want to change ${user.full_name}'s role from "${user.role}" to "${newRole}"?`
    });
  };

  // Open verification popup box for location change
  const requestPlaceChange = (user, newPlace) => {
    if (user.place === newPlace) return;
    setConfirmModal({
      type: 'place',
      user: user,
      newValue: newPlace,
      title: 'Confirm Center Location Change',
      message: `Are you sure you want to change ${user.full_name}'s assigned center from "${user.place || 'Unassigned'}" to "${newPlace}"?`
    });
  };

  // Execute API calls after confirmation popup
  const handleConfirmAction = async () => {
    if (!confirmModal) return;
    const { type, user, newValue } = confirmModal;
    setConfirmModal(null);

    if (type === 'role') {
      await executeRoleChange(user, newValue);
    } else if (type === 'place') {
      await executePlaceChange(user, newValue);
    } else if (type === 'status') {
      await executeStatusChange(user, newValue);
    }
  };

  const executeStatusChange = async (user, newStatus) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${user.id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        triggerToast(`Account status updated to "${newStatus}" for ${user.full_name}!`);
        fetchStaffData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const executeRoleChange = async (user, newRole) => {
    try {
      const payload = { role: newRole };
      if (newRole === 'Manager') payload.place = 'All Centers';
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${user.id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        triggerToast(`Assigned role changed to "${newRole}" for ${user.full_name} successfully!`);
        fetchStaffData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const executePlaceChange = async (user, newPlace) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${user.id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ place: newPlace })
      });
      if (response.ok) {
        triggerToast(`Assigned location changed to "${newPlace}" for ${user.full_name} successfully!`);
        fetchStaffData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteUser = async (userId, name) => {
    if (window.confirm(`Delete staff record for ${name}?`)) {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${userId}/`, { method: 'DELETE' });
        if (response.ok) {
          triggerToast(`Staff record for ${name} deleted successfully.`);
          fetchStaffData();
        }
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleUpdateStaff = async (e) => {
    e.preventDefault();
    if (!editingStaff) return;
    setEditStatusMsg('Saving changes...');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${editingStaff.id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingStaff)
      });

      if (response.ok) {
        triggerToast(`Profile details updated for ${editingStaff.full_name} successfully!`);
        setEditingStaff(null);
        setEditStatusMsg('');
        fetchStaffData();
      } else {
        const err = await response.json();
        let errorText = "Failed to update profile. Please check your inputs.";
        
        if (err.email) errorText = "This email address is already in use by another staff member.";
        else if (err.username) errorText = "This username is already taken by another staff member.";
        else if (err.detail) errorText = err.detail;
        else if (typeof err === 'object' && Object.values(err).length > 0) {
          const firstError = Object.values(err)[0];
          errorText = Array.isArray(firstError) ? firstError[0] : firstError;
        }

        setEditStatusMsg(errorText);
      }
    } catch (error) {
      setEditStatusMsg('Network error while saving changes.');
    }
  };

  // Filtered lists
  const pendingStaff = staffUsers.filter(u =>
    u.status === 'Pending' &&
    (roleFilter === 'All' || u.role === roleFilter) &&
    (placeFilter === 'All' || (u.place === placeFilter || (u.role === 'Manager' && placeFilter === 'All Centers')))
  );

  const approvedStaff = staffUsers.filter(u =>
    u.status === 'Approved' &&
    (roleFilter === 'All' || u.role === roleFilter) &&
    (placeFilter === 'All' || (u.place === placeFilter || (u.role === 'Manager' && placeFilter === 'All Centers')))
  );

  return (
    <div className="page-container table-page-container" style={{ position: 'relative' }}>

      {/* TOAST POPUP MESSAGE NOTIFICATION */}
      {toastMessage && (
        <div style={{
          position: 'fixed', top: '25px', right: '25px',
          background: 'linear-gradient(135deg, #0ba355 0%, #059669 100%)', color: 'white',
          padding: '14px 22px', borderRadius: '14px', fontSize: '13.5px', fontWeight: '700',
          boxShadow: '0 10px 30px rgba(11, 163, 85, 0.35)', display: 'flex', alignItems: 'center', gap: '10px',
          zIndex: 10000
        }}>
          <span style={{ fontSize: '16px', fontWeight: 'bold' }}>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* VERIFICATION / CONFIRMATION POPUP BOX */}
      {confirmModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px'
        }} onClick={() => setConfirmModal(null)}>
          <div style={{
            background: 'white', borderRadius: '24px', maxWidth: '460px', width: '100%',
            padding: '30px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
            border: '1px solid #e2e8f0', textAlign: 'center'
          }} onClick={(e) => e.stopPropagation()}>

            <div style={{
              width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#fff7ed',
              color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px auto', fontSize: '26px', border: '2px solid #ffedd5'
            }}>
              ⚠️
            </div>

            <h3 style={{ margin: '0 0 10px 0', fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>
              {confirmModal.title}
            </h3>

            <p style={{ margin: '0 0 25px 0', color: '#475569', fontSize: '14px', lineHeight: '1.5' }}>
              {confirmModal.message}
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => setConfirmModal(null)}
                style={{
                  flex: 1, padding: '12px 20px', borderRadius: '12px', border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc', color: '#475569', fontWeight: '700', fontSize: '13px',
                  cursor: 'pointer', transition: 'all 0.2s'
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmAction}
                style={{
                  flex: 1, padding: '12px 20px', borderRadius: '12px', border: 'none',
                  backgroundColor: '#0ba355', color: 'white', fontWeight: '700', fontSize: '13px',
                  cursor: 'pointer', boxShadow: '0 4px 12px rgba(11, 163, 85, 0.3)', transition: 'all 0.2s'
                }}
              >
                Confirm & Update
              </button>
            </div>

          </div>
        </div>
      )}

      <div className="table-wrapper" style={{ maxWidth: '100%', width: '100%', boxSizing: 'border-box' }}>

        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '15px' }}>
          <div>
            <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', margin: '0 0 6px 0' }}>Staff Details & Management</h1>
            <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>Approve staff registration requests, reassign roles, update locations, and edit staff profiles.</p>
          </div>
        </div>

        {/* Navigation Tab Bar */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '25px', borderBottom: '2px solid #e2e8f0', paddingBottom: '14px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveTab('Approved')}
            style={{
              padding: '10px 24px', borderRadius: '50px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s',
              background: activeTab === 'Approved' ? '#f0fdf4' : 'white',
              color: activeTab === 'Approved' ? '#15803d' : '#64748b',
              border: activeTab === 'Approved' ? '1px solid #dcfce7' : '1px solid #cbd5e1'
            }}>
            Active Staff ({approvedStaff.length})
          </button>

          <button
            onClick={() => setActiveTab('Pending')}
            style={{
              padding: '10px 24px', borderRadius: '50px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s',
              background: pendingStaff.length > 0 ? (activeTab === 'Pending' ? '#dc2626' : '#fef2f2') : (activeTab === 'Pending' ? '#fff7ed' : 'white'),
              color: pendingStaff.length > 0 ? (activeTab === 'Pending' ? 'white' : '#dc2626') : (activeTab === 'Pending' ? '#c2410c' : '#64748b'),
              border: pendingStaff.length > 0 ? (activeTab === 'Pending' ? '1px solid #b91c1c' : '1px solid #fca5a5') : (activeTab === 'Pending' ? '1px solid #ffedd5' : '1px solid #cbd5e1'),
              boxShadow: pendingStaff.length > 0 ? '0 2px 8px rgba(220, 38, 38, 0.25)' : 'none'
            }}>
            Pending Staff Requests <span style={{
              backgroundColor: pendingStaff.length > 0 ? (activeTab === 'Pending' ? 'white' : '#ef4444') : '#e2e8f0',
              color: pendingStaff.length > 0 ? (activeTab === 'Pending' ? '#dc2626' : 'white') : '#475569',
              padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', marginLeft: '6px'
            }}>{pendingStaff.length}</span>
          </button>
        </div>

        {/* FILTERS */}
        <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', color: '#475569' }}>Role:</label>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                if (e.target.value === 'Manager') setPlaceFilter('All');
              }}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', backgroundColor: 'white' }}
            >
              <option value="All">All Roles</option>
              <option value="Manager">Manager</option>
              <option value="Head">Director</option>
              <option value="Assessor">Assessor</option>
              <option value="Mentor">Mentor</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', color: '#475569' }}>Center (Place):</label>
            <select
              value={roleFilter === 'Manager' ? 'All' : placeFilter}
              onChange={(e) => setPlaceFilter(e.target.value)}
              disabled={roleFilter === 'Manager'}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                outline: 'none',
                backgroundColor: roleFilter === 'Manager' ? '#f1f5f9' : 'white',
                color: roleFilter === 'Manager' ? '#94a3b8' : 'inherit',
                cursor: roleFilter === 'Manager' ? 'not-allowed' : 'pointer'
              }}
            >
              <option value="All">All Centers</option>
              <option value="Online">Online</option>
              <option value="Calicut">Calicut</option>
              <option value="Narikkuni">Narikkuni</option>
              <option value="Palolithazham">Palolithazham</option>
              <option value="Ellettil Vattoly">Ellettil Vattoly</option>
            </select>
          </div>
        </div>

        {/* STAFF TABLES */}
        <div style={{ background: 'white', borderRadius: '20px', padding: '25px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', marginBottom: '20px' }}>
            {activeTab === 'Pending' ? 'Pending Staff Account Registrations' : 'Approved Active Staff Accounts'}
          </h3>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b', fontWeight: '600' }}>Loading staff accounts...</div>
          ) : (activeTab === 'Pending' ? pendingStaff : approvedStaff).length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b', background: '#f8fafc', borderRadius: '12px' }}>
              No {activeTab.toLowerCase()} staff accounts.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="student-table" style={{ fontSize: '0.9rem', width: '100%', borderCollapse: 'separate', borderSpacing: '0' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '14px 16px' }}>Staff Profile</th>
                    <th style={{ padding: '14px 16px' }}>Contact Info</th>
                    <th style={{ padding: '14px 16px' }}>Assigned Role / Position</th>
                    <th style={{ padding: '14px 16px' }}>Assigned Location</th>
                    <th style={{ padding: '14px 16px' }}>Emergency Contact</th>
                    <th style={{ textAlign: 'center', padding: '14px 16px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeTab === 'Pending' ? pendingStaff : approvedStaff).map(user => (
                    <tr
                      key={user.id}
                      className="log-row"
                      onClick={() => setSelectedStaff(user)}
                      style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}
                      title="Click anywhere on row to view full staff details"
                    >
                      <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          {user.profile_photo ? (
                            <img src={user.profile_photo} alt={user.full_name} style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                          ) : (
                            <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: '#f1f5f9', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '16px', border: '1px solid #cbd5e1' }}>
                              {user.full_name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: '700', color: '#0ba355', fontSize: '14px', textDecoration: 'underline' }}>{user.full_name}</div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>@{user.username}</div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                        <div style={{ fontSize: '12px', color: '#1e293b', marginBottom: '2px' }}><strong>Phone 1:</strong> {user.phone_number_1}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}><strong>Phone 2:</strong> {user.phone_number_2}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>{user.email}</div>
                      </td>

                      <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                        {user.role === 'Manager' ? (
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#ef4444', background: '#fee2e2', padding: '6px 10px', borderRadius: '6px' }}>Manager</span>
                        ) : (
                          <select
                            value={user.role}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => { e.stopPropagation(); requestRoleChange(user, e.target.value); }}
                            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: '700', backgroundColor: '#f8fafc', color: '#2563eb', cursor: 'pointer', outline: 'none' }}
                          >
                            <option value="Head">Director</option>
                            <option value="Assessor">Assessor</option>
                            <option value="Mentor">Mentor</option>
                          </select>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                        {user.role === 'Manager' ? (
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#94a3b8' }}>-</span>
                        ) : (
                          <select
                            value={user.place}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => { e.stopPropagation(); requestPlaceChange(user, e.target.value); }}
                            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: '700', backgroundColor: '#f8fafc', color: '#059669', cursor: 'pointer', outline: 'none' }}
                          >
                            <option value="Online">Online</option>
                            <option value="Calicut">Calicut</option>
                            <option value="Narikkuni">Narikkuni</option>
                            <option value="Palolithazham">Palolithazham</option>
                            <option value="Ellettil Vattoly">Ellettil Vattoly</option>
                          </select>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                        <div style={{ fontSize: '12px', color: '#334155', fontWeight: '600' }}>{user.emergency_contact_person}: {user.emergency_phone_number}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>DOB: {user.date_of_birth}</div>
                      </td>

                      <td style={{ padding: '14px 16px', verticalAlign: 'middle', textAlign: 'center' }}>
                        {user.role === 'Manager' && user.id !== currentUser.id ? (
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#94a3b8' }}>Restricted</span>
                        ) : (
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                            {user.status !== 'Pending' && (
                              <button
                                onClick={(e) => { e.stopPropagation(); setEditingStaff({ ...user }); }}
                                style={{ background: '#fef3c7', color: '#d97706', border: '1px solid #fde68a', borderRadius: '20px', padding: '7px 16px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s' }}
                              >
                                Edit Profile
                              </button>
                            )}

                            {user.role !== 'Manager' && (
                              <>
                                {user.status === 'Pending' ? (
                                  <>
                                    <button onClick={(e) => { e.stopPropagation(); executeStatusChange(user, 'Approved'); }} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: '20px', padding: '7px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(16,185,129,0.2)' }}>
                                      Approve
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); executeStatusChange(user, 'Rejected'); }} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '20px', padding: '7px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(239,68,68,0.2)' }}>
                                      Reject
                                    </button>
                                  </>
                                ) : (
                                  <button onClick={(e) => { e.stopPropagation(); handleDeleteUser(user.id, user.full_name); }} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '20px', padding: '7px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s' }}>
                                    Delete
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* EDIT STAFF ACCOUNT MODAL */}
      {editingStaff && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px'
        }} onClick={() => setEditingStaff(null)}>
          <div style={{
            background: 'white', borderRadius: '24px', maxWidth: '650px', width: '100%',
            maxHeight: '90vh', overflowY: 'auto', padding: '35px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
            border: '1px solid #e2e8f0', position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>

            <button
              onClick={() => setEditingStaff(null)}
              style={{
                position: 'absolute', top: '20px', right: '20px', background: '#f1f5f9', border: 'none',
                borderRadius: '50%', width: '36px', height: '36px', fontSize: '18px', fontWeight: 'bold',
                color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              ✕
            </button>

            <h3 style={{ margin: '0 0 6px 0', fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>
              Edit Staff Profile: {editingStaff.full_name}
            </h3>
            <p style={{ margin: '0 0 20px 0', color: '#64748b', fontSize: '13px' }}>Update personal details, contact info, and subjects assigned.</p>

            {editStatusMsg && (
              <div style={{ padding: '10px 14px', backgroundColor: editStatusMsg.startsWith('Error') ? '#fee2e2' : '#e0f2fe', color: editStatusMsg.startsWith('Error') ? '#dc2626' : '#0369a1', borderRadius: '8px', fontSize: '12px', fontWeight: '600', marginBottom: '15px' }}>
                {editStatusMsg}
              </div>
            )}

            <form onSubmit={handleUpdateStaff}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Full Name <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="text"
                    value={editingStaff.full_name || ''}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, full_name: e.target.value }))}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Email Address <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="email"
                    value={editingStaff.email || ''}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, email: e.target.value }))}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Username <span style={{ color: 'red' }}>*</span></label>
                <input
                  type="text"
                  value={editingStaff.username || ''}
                  onChange={(e) => setEditingStaff(prev => ({ ...prev, username: e.target.value.toLowerCase().replace(/\s+/g, '') }))}
                  required
                  placeholder="e.g. johndoe"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Phone Number 1 <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="tel"
                    value={editingStaff.phone_number_1 || ''}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, phone_number_1: e.target.value }))}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Phone Number 2 <span style={{ color: 'red' }}>*</span></label>
                  <input
                    type="tel"
                    value={editingStaff.phone_number_2 || ''}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, phone_number_2: e.target.value }))}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Date of Birth</label>
                  <input
                    type="date"
                    value={editingStaff.date_of_birth || ''}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Joining Date</label>
                  <input
                    type="date"
                    value={editingStaff.joining_date || ''}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, joining_date: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Emergency Contact Person</label>
                  <select
                    value={editingStaff.emergency_contact_person || 'Mother'}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, emergency_contact_person: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box', backgroundColor: 'white' }}
                  >
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Emergency Phone</label>
                  <input
                    type="tel"
                    value={editingStaff.emergency_phone_number || ''}
                    onChange={(e) => setEditingStaff(prev => ({ ...prev, emergency_phone_number: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Address</label>
                <input
                  type="text"
                  value={editingStaff.address || ''}
                  onChange={(e) => setEditingStaff(prev => ({ ...prev, address: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>Subjects & Classes Handling</label>
                <textarea
                  value={editingStaff.subjects_classes_handling || ''}
                  onChange={(e) => setEditingStaff(prev => ({ ...prev, subjects_classes_handling: e.target.value }))}
                  rows={3}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  style={{ background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '10px', padding: '10px 18px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ background: '#0ba355', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 22px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAILED STAFF PROFILE MODAL */}
      {selectedStaff && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px'
        }} onClick={() => setSelectedStaff(null)}>
          <div style={{
            background: 'white', borderRadius: '24px', maxWidth: '650px', width: '100%',
            maxHeight: '90vh', overflowY: 'auto', padding: '35px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
            border: '1px solid #e2e8f0', position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>

            <button
              onClick={() => setSelectedStaff(null)}
              style={{
                position: 'absolute', top: '20px', right: '20px', background: '#f1f5f9', border: 'none',
                borderRadius: '50%', width: '36px', height: '36px', fontSize: '18px', fontWeight: 'bold',
                color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              ✕
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '25px', paddingBottom: '20px', borderBottom: '2px solid #f1f5f9' }}>
              {selectedStaff.profile_photo ? (
                <img src={selectedStaff.profile_photo} alt={selectedStaff.full_name} style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '3px solid #0ba355' }} />
              ) : (
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: '#f1f5f9', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '32px', border: '3px solid #0ba355' }}>
                  {selectedStaff.full_name?.charAt(0)}
                </div>
              )}

              <div>
                <h2 style={{ margin: '0 0 4px 0', fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>{selectedStaff.full_name}</h2>
                <div style={{ fontSize: '14px', color: '#64748b', marginBottom: '10px' }}>@{selectedStaff.username}</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', padding: '4px 10px', borderRadius: '6px', backgroundColor: selectedStaff.role === 'Manager' ? '#ef4444' : selectedStaff.role === 'Head' ? '#f59e0b' : selectedStaff.role === 'Assessor' ? '#3b82f6' : '#10b981', color: 'white' }}>
                    {selectedStaff.role}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: '700', padding: '4px 10px', borderRadius: '6px', backgroundColor: '#e2e8f0', color: '#334155' }}>
                    📍 {selectedStaff.role === 'Manager' ? 'All Centers' : selectedStaff.place}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: '700', padding: '4px 10px', borderRadius: '6px', backgroundColor: selectedStaff.status === 'Approved' ? '#dcfce7' : selectedStaff.status === 'Pending' ? '#ffedd5' : '#fee2e2', color: selectedStaff.status === 'Approved' ? '#15803d' : selectedStaff.status === 'Pending' ? '#c2410c' : '#dc2626' }}>
                    {selectedStaff.status}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <h4 style={{ fontSize: '12px', color: '#0ba355', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>Contact Information</h4>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '6px' }}><strong>Phone 1:</strong> {selectedStaff.phone_number_1 || 'N/A'}</div>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '6px' }}><strong>Phone 2:</strong> {selectedStaff.phone_number_2 || 'N/A'}</div>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '16px' }}><strong>Email:</strong> {selectedStaff.email || 'N/A'}</div>

                <h4 style={{ fontSize: '12px', color: '#0ba355', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>Emergency Contact</h4>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '4px' }}><strong>Person:</strong> {selectedStaff.emergency_contact_person || 'N/A'}</div>
                <div style={{ fontSize: '13px', color: '#334155' }}><strong>Phone:</strong> {selectedStaff.emergency_phone_number || 'N/A'}</div>
              </div>

              <div>
                <h4 style={{ fontSize: '12px', color: '#0ba355', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>Personal Details</h4>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '6px' }}><strong>Date of Birth:</strong> {selectedStaff.date_of_birth || 'N/A'}</div>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '6px' }}><strong>Joining Date:</strong> {selectedStaff.joining_date || 'N/A'}</div>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '16px' }}><strong>Address:</strong> {selectedStaff.address || 'N/A'}</div>

                <h4 style={{ fontSize: '12px', color: '#0ba355', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>Classes & Subjects</h4>
                <div style={{ fontSize: '13px', color: '#334155', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  {selectedStaff.subjects_classes_handling || 'No subjects specified'}
                </div>
              </div>
            </div>

            <div style={{ marginTop: '25px', textAlign: 'right' }}>
              <button
                onClick={() => setSelectedStaff(null)}
                style={{ background: '#0f172a', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 22px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
              >
                Close Profile
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default StaffDetails;

