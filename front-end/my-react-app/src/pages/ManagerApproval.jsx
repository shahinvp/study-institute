import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function ManagerApproval() {
  const [staffUsers, setStaffUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('Pending'); // Pending or Approved
  const navigate = useNavigate();

  useEffect(() => {
    fetchStaffUsers();
    const interval = setInterval(() => {
      fetchStaffUsers(true);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchStaffUsers = async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/`);
      if (response.ok) {
        const data = await response.json();
        setStaffUsers(data);
      } else {
        if (!isSilent) setErrorMsg('Failed to load staff accounts.');
      }
    } catch (err) {
      console.error(err);
      if (!isSilent) setErrorMsg('Network connection error.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  const handleStatusChange = async (userId, newStatus) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${userId}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        fetchStaffUsers();
      } else {
        alert('Failed to update user status.');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      const payload = { role: newRole };
      if (newRole === 'Manager') {
        payload.place = 'All Centers';
      }
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${userId}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        fetchStaffUsers();
      } else {
        alert('Failed to reassign role.');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handlePlaceChange = async (userId, newPlace) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${userId}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ place: newPlace })
      });
      if (response.ok) {
        fetchStaffUsers();
      } else {
        alert('Failed to update center place.');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteUser = async (userId, name) => {
    if (window.confirm(`Are you sure you want to delete the staff record for ${name}?`)) {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/${userId}/`, {
          method: 'DELETE'
        });
        if (response.ok) {
          fetchStaffUsers();
        }
      } catch (error) {
        console.error(error);
      }
    }
  };

  const filteredUsers = staffUsers.filter(u => activeTab === 'Pending' ? u.status === 'Pending' : u.status === 'Approved');

  return (
    <div className="page-container table-page-container">
      <div className="table-wrapper" style={{ maxWidth: '100%', width: '100%' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: '0 0 5px 0' }}>Staff Account & Position Management</h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>Review registration requests, approve staff members, and assign positions & centers.</p>
          </div>
          <button 
            onClick={() => navigate('/staff-register')}
            style={{ background: '#0ba355', color: 'white', border: 'none', borderRadius: '50px', padding: '10px 20px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
          >
            + Register Staff
          </button>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' }}>
          <button 
            onClick={() => setActiveTab('Pending')}
            style={{
              padding: '10px 20px', borderRadius: '50px', border: 'none', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer',
              background: activeTab === 'Pending' ? '#fff7ed' : '#f8fafc',
              color: activeTab === 'Pending' ? '#c2410c' : '#64748b',
              border: activeTab === 'Pending' ? '1px solid #ffedd5' : '1px solid #e2e8f0'
            }}>
            Pending Requests ({staffUsers.filter(u => u.status === 'Pending').length})
          </button>
          <button 
            onClick={() => setActiveTab('Approved')}
            style={{
              padding: '10px 20px', borderRadius: '50px', border: 'none', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer',
              background: activeTab === 'Approved' ? '#f0fdf4' : '#f8fafc',
              color: activeTab === 'Approved' ? '#15803d' : '#64748b',
              border: activeTab === 'Approved' ? '1px solid #dcfce7' : '1px solid #e2e8f0'
            }}>
            Approved Staff ({staffUsers.filter(u => u.status === 'Approved').length})
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading staff users...</div>
        ) : filteredUsers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b', background: 'white', borderRadius: '16px' }}>
            No {activeTab.toLowerCase()} staff accounts found.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="student-table" style={{ fontSize: '0.9rem' }}>
              <thead>
                <tr>
                  <th>Staff Profile</th>
                  <th>Contact Info</th>
                  <th>Assigned Position (Role)</th>
                  <th>Assigned Place</th>
                  <th>Emergency Contact</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => (
                  <tr key={user.id} className="log-row">
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {user.profile_photo ? (
                          <img src={user.profile_photo} alt={user.full_name} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e2e8f0', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '16px' }}>
                            {user.full_name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: '700', color: '#1e293b' }}>{user.full_name}</div>
                          <div style={{ fontSize: '12px', color: '#64748b' }}>@{user.username}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div style={{ fontSize: '12px', color: '#1e293b' }}><strong>Phone 1:</strong> {user.phone_number_1}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}><strong>Phone 2:</strong> {user.phone_number_2}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>{user.email}</div>
                    </td>

                    <td>
                      {user.role === 'Manager' ? (
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#ef4444', background: '#fee2e2', padding: '4px 8px', borderRadius: '6px' }}>Manager</span>
                      ) : (
                        <select 
                          value={user.role} 
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 'bold', backgroundColor: '#f8fafc', color: '#2563eb' }}
                        >
                          <option value="Manager">Manager</option>
                          <option value="Head">Head</option>
                          <option value="Assessor">Assessor</option>
                          <option value="Mentor">Mentor</option>
                        </select>
                      )}
                    </td>

                    <td>
                      {user.role === 'Manager' ? (
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>-</span>
                      ) : (
                        <select 
                          value={user.place} 
                          onChange={(e) => handlePlaceChange(user.id, e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 'bold', backgroundColor: '#f8fafc', color: '#059669' }}
                        >
                          <option value="Online">Online</option>
                          <option value="Calicut">Calicut</option>
                          <option value="Narikkuni">Narikkuni</option>
                          <option value="Palolithazham">Palolithazham</option>
                          <option value="Ellettil Vattoly">Ellettil Vattoly</option>
                        </select>
                      )}
                    </td>

                    <td>
                      <div style={{ fontSize: '12px', color: '#334155' }}>{user.emergency_contact_person}: {user.emergency_phone_number}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>DOB: {user.date_of_birth}</div>
                    </td>

                    <td>
                      {user.role === 'Manager' ? (
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#94a3b8' }}>Restricted</span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          {user.status === 'Pending' ? (
                            <>
                              <button onClick={() => handleStatusChange(user.id, 'Approved')} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: '20px', padding: '6px 14px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                                Approve
                              </button>
                              <button onClick={() => handleStatusChange(user.id, 'Rejected')} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '20px', padding: '6px 14px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                                Reject
                              </button>
                            </>
                          ) : (
                            <button onClick={() => handleDeleteUser(user.id, user.full_name)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '20px', padding: '6px 14px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                              Delete Account
                            </button>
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
  );
}

export default ManagerApproval;

