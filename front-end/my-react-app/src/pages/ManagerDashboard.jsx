import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function ManagerDashboard() {
  const [staffUsers, setStaffUsers] = useState([]);
  const [students, setStudents] = useState([]);
  const [basicStudents, setBasicStudents] = useState([]);
  const [classLogs, setClassLogs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [centerDetailModal, setCenterDetailModal] = useState(null); // Center detail view modal
  const navigate = useNavigate();

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(() => {
      fetchAllData(true);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchAllData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [staffRes, studRes, basicRes, logRes, payRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/`),
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/users/`),
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/basic-users/`),
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/class-logs/`),
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/`)
      ]);

      if (staffRes.ok) setStaffUsers(await staffRes.json());
      if (studRes.ok) setStudents(await studRes.json());
      if (basicRes.ok) setBasicStudents(await basicRes.json());
      if (logRes.ok) setClassLogs(await logRes.json());
      if (payRes.ok) setPayments(await payRes.json());
    } catch (err) {
      console.error('Error loading dashboard metrics:', err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  // Metrics Calculations
  const pendingStaff = staffUsers.filter(u => u.status === 'Pending');
  const approvedStaff = staffUsers.filter(u => u.status === 'Approved');
  const totalRevenue = payments.reduce((acc, p) => acc + parseFloat(p.total_paid || 0), 0);
  const totalOutstanding = payments.reduce((acc, p) => acc + parseFloat(p.outstanding_balance || 0), 0);

  // Center breakdowns
  const centers = ['Calicut', 'Narikkuni', 'Palolithazham', 'Ellettil Vattoly', 'Online'];
  const centerStats = centers.map(c => {
    const studentCount = basicStudents.filter(s => s.place?.toLowerCase() === c.toLowerCase()).length;
    const staffCount = approvedStaff.filter(s => s.place?.toLowerCase() === c.toLowerCase()).length;
    const logCount = classLogs.filter(l => l.place?.toLowerCase() === c.toLowerCase()).length;
    return { name: c, studentCount, staffCount, logCount };
  });

  // Modal data for center details
  const modalCenterStudents = centerDetailModal ? basicStudents.filter(s => s.place?.toLowerCase() === centerDetailModal.centerName.toLowerCase()) : [];
  const modalCenterStaff = centerDetailModal ? approvedStaff.filter(s => s.place?.toLowerCase() === centerDetailModal.centerName.toLowerCase()) : [];
  const modalCenterLogs = centerDetailModal ? classLogs.filter(l => l.place?.toLowerCase() === centerDetailModal.centerName.toLowerCase()) : [];

  return (
    <div className="page-container table-page-container">
      <div className="table-wrapper" style={{ maxWidth: '100%', width: '100%', boxSizing: 'border-box' }}>
        
        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '15px' }}>
          <div>
            <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', margin: '0 0 6px 0' }}>Manager Executive Dashboard</h1>
            <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>Center performance metrics, student enrollment summary, and financial breakdown.</p>
          </div>
        </div>

        <style>{`
        .manager-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
          gap: 20px;
          margin-bottom: 30px;
        }
        .manager-card {
          border-radius: 18px;
          padding: 22px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .manager-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05) !important;
        }
        .manager-card-title {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 8px;
        }
        .manager-card-value {
          font-size: 28px;
          font-weight: 800;
        }
        .manager-card-footer {
          font-size: 12px;
          margin-top: 8px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        @media (max-width: 600px) {
          .manager-stats-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
          }
          .manager-card {
            padding: 16px;
            border-radius: 14px;
          }
          .manager-card-title {
            font-size: 10px;
            margin-bottom: 6px;
            line-height: 1.2;
          }
          .manager-card-value {
            font-size: 22px;
          }
          .manager-card-footer {
            font-size: 10px;
            margin-top: 6px;
          }
        }
      `}</style>

      {/* Analytics Summary Cards Grid */}
      <div className="manager-stats-grid">
          
        <div 
          onClick={() => navigate('/view-basic-students')}
          className="manager-card"
          style={{ background: 'white', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)' }}
        >
          <div className="manager-card-title" style={{ color: '#64748b' }}>Total Basic Students</div>
          <div className="manager-card-value" style={{ color: '#0f172a' }}>{basicStudents.length}</div>
          <div className="manager-card-footer" style={{ color: '#0ba355' }}>Active Across Centers →</div>
        </div>

        <div 
          onClick={() => navigate('/view-students')}
          className="manager-card"
          style={{ background: 'white', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)' }}
        >
          <div className="manager-card-title" style={{ color: '#64748b' }}>Assessed Students</div>
          <div className="manager-card-value" style={{ color: '#2563eb' }}>{students.length}</div>
          <div className="manager-card-footer" style={{ color: '#2563eb' }}>Completed Reports →</div>
        </div>

        <div 
          onClick={() => navigate('/payments')}
          className="manager-card"
          style={{ background: 'white', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)' }}
        >
          <div className="manager-card-title" style={{ color: '#64748b' }}>Total Fee Collected</div>
          <div className="manager-card-value" style={{ color: '#059669' }}>₹{totalRevenue.toLocaleString()}</div>
          <div className="manager-card-footer" style={{ color: '#dc2626' }}>Due: ₹{totalOutstanding.toLocaleString()}</div>
        </div>

        <div 
          onClick={() => navigate('/staff-details')}
          className="manager-card"
          style={{ 
            background: pendingStaff.length > 0 ? '#fef2f2' : 'white', 
            border: pendingStaff.length > 0 ? '1px solid #fca5a5' : '1px solid #e2e8f0', 
            boxShadow: pendingStaff.length > 0 ? '0 4px 12px rgba(220, 38, 38, 0.15)' : '0 4px 6px -1px rgba(0,0,0,0.03)' 
          }}
        >
          <div className="manager-card-title" style={{ color: pendingStaff.length > 0 ? '#991b1b' : '#64748b' }}>Pending Approvals</div>
          <div className="manager-card-value" style={{ color: pendingStaff.length > 0 ? '#dc2626' : '#64748b' }}>{pendingStaff.length}</div>
          <div className="manager-card-footer" style={{ color: pendingStaff.length > 0 ? '#dc2626' : '#64748b' }}>Staff Account Requests →</div>
        </div>

        </div>

        {/* CENTER PERFORMANCE BREAKDOWN SECTION */}
        <div>
          <h3 style={{ fontSize: '18px', color: '#0f172a', fontWeight: '800', marginBottom: '18px' }}>
            Center Performance Breakdown <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>(Click any metric to view separate data)</span>
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '18px' }}>
            {centerStats.map((cs, idx) => (
              <div key={idx} style={{ background: 'white', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0', boxShadow: '0 2px 5px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a', marginBottom: '14px', borderBottom: '2px solid #0ba355', paddingBottom: '6px', display: 'inline-block' }}>
                  📍 {cs.name} Center
                </div>
                
                {/* Basic Students Clickable Row */}
                <div 
                  onClick={() => setCenterDetailModal({ centerName: cs.name, type: 'students' })}
                  style={{ fontSize: '13px', color: '#475569', padding: '8px 10px', borderRadius: '8px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', backgroundColor: '#f8fafc', border: '1px solid #f1f5f9', transition: 'all 0.2s' }}
                  title={`Click to view all Basic Students at ${cs.name}`}
                >
                  <span>Basic Students:</span>
                  <strong style={{ color: '#0ba355', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {cs.studentCount} <span style={{ fontSize: '11px', color: '#94a3b8' }}>→</span>
                  </strong>
                </div>

                {/* Staff Members Clickable Row */}
                <div 
                  onClick={() => setCenterDetailModal({ centerName: cs.name, type: 'staff' })}
                  style={{ fontSize: '13px', color: '#475569', padding: '8px 10px', borderRadius: '8px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', backgroundColor: '#f8fafc', border: '1px solid #f1f5f9', transition: 'all 0.2s' }}
                  title={`Click to view all Staff Members at ${cs.name}`}
                >
                  <span>Staff Members:</span>
                  <strong style={{ color: '#2563eb', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {cs.staffCount} <span style={{ fontSize: '11px', color: '#94a3b8' }}>→</span>
                  </strong>
                </div>

                {/* Class Logs Clickable Row */}
                <div 
                  onClick={() => setCenterDetailModal({ centerName: cs.name, type: 'logs' })}
                  style={{ fontSize: '13px', color: '#475569', padding: '8px 10px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', backgroundColor: '#f8fafc', border: '1px solid #f1f5f9', transition: 'all 0.2s' }}
                  title={`Click to view all Class Session Logs at ${cs.name}`}
                >
                  <span>Class Logs:</span>
                  <strong style={{ color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {cs.logCount} <span style={{ fontSize: '11px', color: '#94a3b8' }}>→</span>
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* CENTER PERFORMANCE DETAILED DATA MODAL */}
      {centerDetailModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px'
        }} onClick={() => setCenterDetailModal(null)}>
          <div style={{
            background: 'white', borderRadius: '24px', maxWidth: '900px', width: '100%',
            maxHeight: '90vh', overflowY: 'auto', padding: '35px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
            border: '1px solid #e2e8f0', position: 'relative'
          }} onClick={(e) => e.stopPropagation()}>
            
            {/* Close Button */}
            <button 
              onClick={() => setCenterDetailModal(null)}
              style={{
                position: 'absolute', top: '20px', right: '20px', background: '#f1f5f9', border: 'none',
                borderRadius: '50%', width: '36px', height: '36px', fontSize: '18px', fontWeight: 'bold',
                color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              ✕
            </button>

            {/* Modal Title & Center Header */}
            <div style={{ marginBottom: '20px', paddingBottom: '15px', borderBottom: '2px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ background: '#0ba355', color: 'white', padding: '4px 12px', borderRadius: '6px', fontWeight: '800', fontSize: '12px', textTransform: 'uppercase' }}>
                  Center Records
                </span>
                <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '800', color: '#0f172a' }}>
                  {centerDetailModal.centerName} Location
                </h2>
              </div>
            </div>

            {/* Inner Modal Metric Switcher Tabs */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <button 
                onClick={() => setCenterDetailModal(prev => ({ ...prev, type: 'students' }))}
                style={{
                  padding: '8px 18px', borderRadius: '50px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                  background: centerDetailModal.type === 'students' ? '#0ba355' : '#f1f5f9',
                  color: centerDetailModal.type === 'students' ? 'white' : '#475569'
                }}
              >
                Basic Students ({modalCenterStudents.length})
              </button>

              <button 
                onClick={() => setCenterDetailModal(prev => ({ ...prev, type: 'staff' }))}
                style={{
                  padding: '8px 18px', borderRadius: '50px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                  background: centerDetailModal.type === 'staff' ? '#2563eb' : '#f1f5f9',
                  color: centerDetailModal.type === 'staff' ? 'white' : '#475569'
                }}
              >
                Staff Members ({modalCenterStaff.length})
              </button>

              <button 
                onClick={() => setCenterDetailModal(prev => ({ ...prev, type: 'logs' }))}
                style={{
                  padding: '8px 18px', borderRadius: '50px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                  background: centerDetailModal.type === 'logs' ? '#8b5cf6' : '#f1f5f9',
                  color: centerDetailModal.type === 'logs' ? 'white' : '#475569'
                }}
              >
                Class Logs ({modalCenterLogs.length})
              </button>
            </div>

            {/* 1. BASIC STUDENTS TABLE */}
            {centerDetailModal.type === 'students' && (
              <div>
                <h4 style={{ fontSize: '15px', color: '#0f172a', fontWeight: '800', marginBottom: '12px' }}>
                  Basic Students Registered at {centerDetailModal.centerName}
                </h4>
                {modalCenterStudents.length === 0 ? (
                  <div style={{ padding: '30px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', color: '#64748b' }}>
                    No basic students registered at this center.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="student-table" style={{ width: '100%', fontSize: '0.85rem' }}>
                      <thead>
                        <tr>
                          <th>Student Name</th>
                          <th>Age / Grade</th>
                          <th>Parent / Contact</th>
                          <th>Assigned Staff</th>
                          <th>Joining Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modalCenterStudents.map(s => (
                          <tr key={s.id} className="log-row">
                            <td style={{ fontWeight: '700', color: '#1e293b' }}>{s.student_name}</td>
                            <td>{s.age} yrs • Grade {s.class_grade || 'N/A'} ({s.medium})</td>
                            <td>{s.parent_guardian}: {s.contact_number}</td>
                            <td>{s.staff_name || 'Unassigned'}</td>
                            <td>{s.joining_date || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 2. STAFF MEMBERS TABLE */}
            {centerDetailModal.type === 'staff' && (
              <div>
                <h4 style={{ fontSize: '15px', color: '#0f172a', fontWeight: '800', marginBottom: '12px' }}>
                  Active Staff Members Assigned to {centerDetailModal.centerName}
                </h4>
                {modalCenterStaff.length === 0 ? (
                  <div style={{ padding: '30px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', color: '#64748b' }}>
                    No active staff assigned to this center.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="student-table" style={{ width: '100%', fontSize: '0.85rem' }}>
                      <thead>
                        <tr>
                          <th>Staff Profile</th>
                          <th>Role</th>
                          <th>Phone / Email</th>
                          <th>Emergency Contact</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modalCenterStaff.map(st => (
                          <tr key={st.id} className="log-row">
                            <td style={{ fontWeight: '700', color: '#1e293b' }}>{st.full_name} (@{st.username})</td>
                            <td>
                              <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '4px', backgroundColor: st.role === 'Manager' ? '#ef4444' : st.role === 'Head' ? '#f59e0b' : st.role === 'Assessor' ? '#3b82f6' : '#10b981', color: 'white' }}>
                                {st.role}
                              </span>
                            </td>
                            <td>{st.phone_number_1} | {st.email}</td>
                            <td>{st.emergency_contact_person}: {st.emergency_phone_number}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 3. CLASS LOGS TABLE */}
            {centerDetailModal.type === 'logs' && (
              <div>
                <h4 style={{ fontSize: '15px', color: '#0f172a', fontWeight: '800', marginBottom: '12px' }}>
                  Class Session Logs Recorded at {centerDetailModal.centerName}
                </h4>
                {modalCenterLogs.length === 0 ? (
                  <div style={{ padding: '30px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', color: '#64748b' }}>
                    No class session logs found for this center.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="student-table" style={{ width: '100%', fontSize: '0.85rem' }}>
                      <thead>
                        <tr>
                          <th>Log Date</th>
                          <th>Student Name</th>
                          <th>Subject / Topic</th>
                          <th>Mentor Name</th>
                          <th>Key Focus / Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modalCenterLogs.map(l => (
                          <tr key={l.id} className="log-row">
                            <td style={{ fontWeight: '700', color: '#0f172a' }}>{l.log_date || 'N/A'}</td>
                            <td style={{ fontWeight: '700', color: '#1e293b' }}>{l.student_name}</td>
                            <td><strong>{l.subject}:</strong> {l.topic_covered || 'N/A'}</td>
                            <td>{l.mentor_name || 'N/A'}</td>
                            <td>{l.remarks || 'No remarks recorded'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: '25px', textAlign: 'right' }}>
              <button 
                onClick={() => setCenterDetailModal(null)}
                style={{ background: '#0f172a', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 22px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
              >
                Close View
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default ManagerDashboard;

