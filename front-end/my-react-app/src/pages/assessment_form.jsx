import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import logo from '../assets/yellow.png';

function AssessmentForm() {
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
  const role = currentUser?.role;
  const [formData, setFormData] = useState({
    // Basic Info
    student_name: '', age: '', date_of_birth: '', gender: 'Male', class_grade: '', school: '', medium: '', parent_guardian: '', contact_number: '',
    assessment_mode: 'Offline',

    // 1-6 Skills
    beh_eye_contact: -1, beh_sitting_tolerance: -1, beh_attention_concentration: -1, beh_following_instructions: -1,
    eng_alphabet_recognition: -1, eng_phonics_awareness: -1, eng_reading: -1, eng_writing: -1, eng_dictation: -1, eng_vocabulary: -1, eng_sentence_formation: -1,
    mal_letter_recognition: -1, mal_reading: -1, mal_writing: -1, mal_dictation: -1,
    ara_letter_recognition: -1, ara_reading: -1, ara_writing: -1, ara_dictation: -1,
    hin_letter_recognition: -1, hin_reading: -1, hin_writing: -1, hin_dictation: -1,
    math_number_recognition: -1, math_number_writing: -1, math_counting: -1, math_backward_counting: -1, math_before_after_numbers: -1, math_missing_numbers: -1,
    math_addition: -1, math_subtraction: -1, math_multiplication: -1, math_division: -1,
    cog_memory: -1, cog_logical_thinking: -1, cog_problem_solving: -1, cog_visual_perception: -1, cog_pattern_recognition: -1,
    com_listening: -1, com_speaking: -1, com_understanding_instructions: -1, com_answering_questions: -1, com_social_interaction: -1,

    // Text Areas
    strengths: '', areas_needing_improvement: '', home_support_recommendations: '', overall_assessment_summary: '',

    // Interventions
    int_remedial_education: false, int_reading_enhancement: false, int_writing_development: false, int_phonics_training: false, int_number_skill_development: false, int_cognitive_skill_training: false, int_communication_skill_training: false, int_behaviour_management: false, int_parent_guidance: false, int_iep: false,

    // Assessor Details
    assessed_by: '', assessor_designation: '', assessor_signature: '', assessment_date: ''
  });

  const [status, setStatus] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [pdfStudent, setPdfStudent] = useState(null); // The student currently being printed
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();

  const [existingAssessors, setExistingAssessors] = useState([]);

  useEffect(() => {
    fetchExistingAssessors();
    if (id) {
      setIsEditing(true);
      fetchStudentData(id);
    }
  }, [id]);

  const fetchExistingAssessors = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/users/`);
      if (response.ok) {
        const data = await response.json();
        const assessors = [...new Set(data.map(s => s.assessed_by).filter(Boolean))];
        setExistingAssessors(assessors);
      }
    } catch (error) {
      console.error('Failed to fetch existing assessors', error);
    }
  };

  const fetchStudentData = async (studentId) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/users/${studentId}/`);
      if (response.ok) {
        const data = await response.json();
        setFormData(data);
      } else {
        setStatus('Error: Could not load student data for editing.');
      }
    } catch (error) {
      setStatus('Network error while loading student data.');
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleRatingChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const getScoreDescription = (value, scaleType = 'academic') => {
    if (scaleType === 'behaviour') {
      switch (value) {
        case 1: return 'Needs Full Support';
        case 2: return 'Needs Regular support';
        case 3: return 'Improving';
        case 4: return 'Doing well';
        case 5: return 'Excellent';
        default: return 'Not Assessed';
      }
    }
    if (scaleType === 'cognitive') {
      switch (value) {
        case 1: return 'Needs Full Support';
        case 2: return 'Needs Regular Support';
        case 3: return 'Improving';
        case 4: return 'Age Appropriate';
        case 5: return 'Advanced';
        default: return 'Not Assessed';
      }
    }
    if (scaleType === 'communication') {
      switch (value) {
        case 1: return 'Needs Full Support';
        case 2: return 'Needs Regular Support';
        case 3: return 'Improving';
        case 4: return 'Communicates Well';
        case 5: return 'Excellent Communication';
        default: return 'Not Assessed';
      }
    }
    switch (value) {
      case 0: return 'Foundation Support ';
      case 1: return 'Extensive Support ';
      case 2: return 'Moderate Support ';
      case 3: return 'Regular Support ';
      case 4: return 'Minimal Support ';
      case 5: return 'Independent Learning ';
      default: return 'Not Assessed';
    }
  };

  const renderPdfScoreRow = (label, value, scaleType = 'academic') => {
    const score = value !== null && value !== undefined ? value : -1;
    if (score < 0) return null;

    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
          <div style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#000000' }}></div>
          <span style={{ fontSize: '11px', color: '#334155', fontWeight: '600', letterSpacing: '0.1px' }}>{label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flex: 1 }}>
          <div style={{
            fontSize: '10px',
            fontWeight: '600',
            color: '#166534',
            backgroundColor: '#f0fdf4',
            border: `1px solid #bbf7d0`,
            padding: '4px 10px',
            borderRadius: '12px',
            textAlign: 'center',
            letterSpacing: '0.2px',
            width: '160px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justify: 'center',
            boxSizing: 'border-box',
            lineHeight: '1.2'
          }}>
            {getScoreDescription(score, scaleType)}
          </div>
        </div>
      </div>
    );
  };

  const renderPdfScoreGroup = (title, items, scaleType = 'academic', isFullRow = false) => {
    const validItems = items.filter(item => {
      const score = item.value !== null && item.value !== undefined ? item.value : -1;
      return score >= 0;
    });

    if (validItems.length === 0) return null;

    if (isFullRow) {
      return (
        <div style={{
          marginBottom: '25px',
          padding: '25px',
          background: 'rgba(255, 255, 255, 0.45)',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.6)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h4 style={{ fontSize: '13px', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #0ba355', paddingBottom: '6px', margin: '0', display: 'inline-block', fontWeight: '800' }}>{title}</h4>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: '40px', rowGap: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {validItems.slice(0, Math.ceil(validItems.length / 2)).map((item, idx) => (
                <div key={`col1-${idx}`}>{renderPdfScoreRow(item.label, item.value, scaleType)}</div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {validItems.slice(Math.ceil(validItems.length / 2)).map((item, idx) => (
                <div key={`col2-${idx}`}>{renderPdfScoreRow(item.label, item.value, scaleType)}</div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={{
        marginBottom: '20px',
        padding: '20px',
        background: 'rgba(255, 255, 255, 0.45)',
        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        borderRadius: '16px',
        border: '1px solid rgba(255, 255, 255, 0.6)'
      }}>
        <div style={{ marginBottom: '12px' }}>
          <h4 style={{ fontSize: '12px', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #0ba355', paddingBottom: '6px', margin: '0', display: 'inline-block', fontWeight: '800' }}>{title}</h4>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {validItems.map((item, idx) => (
            <div key={idx}>{renderPdfScoreRow(item.label, item.value, scaleType)}</div>
          ))}
        </div>
      </div>
    );
  };

  // Automatic PDF Generator Function
  const handleAutoDownloadPDF = async (student) => {
    setPdfStudent(student);
    setIsGeneratingPdf(true);

    return new Promise((resolve) => {
      setTimeout(async () => {
        const element = document.getElementById('pdf-report-container');
        if (!element) {
          setIsGeneratingPdf(false);
          setPdfStudent(null);
          resolve();
          return;
        }

        try {
          const pages = document.querySelectorAll('.pdf-page-section');
          const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
          });

          const pdfWidth = pdf.internal.pageSize.getWidth();

          for (let i = 0; i < pages.length; i++) {
            const pageElement = pages[i];
            const canvas = await html2canvas(pageElement, {
              scale: 3,
              useCORS: true,
              logging: false
            });

            const imgData = canvas.toDataURL('image/jpeg', 1.0);
            const imgHeight = (canvas.height * pdfWidth) / canvas.width;

            if (i > 0) pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, imgHeight);
          }
          pdf.save(`${student.student_name}_Assessment_Result.pdf`);
        } catch (error) {
          console.error('Error generating PDF:', error);
        } finally {
          setIsGeneratingPdf(false);
          setPdfStudent(null);
          resolve();
        }
      }, 600);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check if at least one intervention is selected
    const interventions = [
      'int_remedial_education', 'int_reading_enhancement', 'int_writing_development', 
      'int_phonics_training', 'int_number_skill_development', 'int_cognitive_skill_training', 
      'int_communication_skill_training', 'int_behaviour_management', 'int_parent_guidance', 'int_iep'
    ];
    if (!interventions.some(key => formData[key])) {
      setStatus('Error: Please select at least one Recommended Intervention.');
      return;
    }

    setStatus(isEditing ? 'Updating assessment...' : 'Submitting assessment...');
    try {
      const url = isEditing
        ? `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/users/${id}/`
        : `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/users/`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const savedStudent = await response.json();
        setStatus('Success! Generating & downloading PDF report...');
        
        // AUTOMATICALLY GENERATE & DOWNLOAD PDF
        await handleAutoDownloadPDF(savedStudent.id ? savedStudent : formData);

        if (role === 'Assessor') {
          setStatus('Assessment submitted and PDF downloaded successfully.');
          setFormData({
            student_name: '', age: '', date_of_birth: '', gender: 'Male', class_grade: '', school: '', medium: '', parent_guardian: '', contact_number: '', assessment_mode: 'Offline',
            beh_eye_contact: -1, beh_sitting_tolerance: -1, beh_attention_concentration: -1, beh_following_instructions: -1,
            eng_alphabet_recognition: -1, eng_phonics_awareness: -1, eng_reading: -1, eng_writing: -1, eng_dictation: -1, eng_vocabulary: -1, eng_sentence_formation: -1,
            mal_letter_recognition: -1, mal_reading: -1, mal_writing: -1, mal_dictation: -1,
            ara_letter_recognition: -1, ara_reading: -1, ara_writing: -1, ara_dictation: -1,
            hin_letter_recognition: -1, hin_reading: -1, hin_writing: -1, hin_dictation: -1,
            math_number_recognition: -1, math_number_writing: -1, math_counting: -1, math_backward_counting: -1, math_before_after_numbers: -1, math_missing_numbers: -1,
            math_addition: -1, math_subtraction: -1, math_multiplication: -1, math_division: -1,
            cog_memory: -1, cog_logical_thinking: -1, cog_problem_solving: -1, cog_visual_perception: -1, cog_pattern_recognition: -1,
            com_listening: -1, com_speaking: -1, com_understanding_instructions: -1, com_answering_questions: -1, com_social_interaction: -1,
            strengths: '', areas_needing_improvement: '', home_support_recommendations: '', overall_assessment_summary: '',
            int_remedial_education: false, int_reading_enhancement: false, int_writing_development: false, int_phonics_training: false, int_number_skill_development: false, int_cognitive_skill_training: false, int_communication_skill_training: false, int_behaviour_management: false, int_parent_guidance: false, int_iep: false,
            assessed_by: '', assessor_designation: '', assessor_signature: '', assessment_date: ''
          });
          setTimeout(() => setStatus(''), 5000);
        } else {
          navigate('/view-students');
        }
      } else {
        const errorData = await response.json();
        setStatus(`Error: ${JSON.stringify(errorData)}`);
      }
    } catch (error) {
      console.error(error);
      setStatus('Network error submitting assessment form.');
    }
  };

  const renderRatingGrid = (title, prefix, skills, customHeaders = null, isRequired = false) => {
    const headers = customHeaders || [0, 1, 2, 3, 4, 5];
    return (
      <div className="assessment-section">
        <h3>{title} {isRequired && <span style={{color: 'red'}}>*</span>}</h3>
        <table className="rating-table">
          <thead>
            <tr>
              <th style={{ width: '40%', textAlign: 'left' }}>Skill</th>
              {headers.map((h, idx) => <th key={idx}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {skills.map(skill => (
              <tr key={skill.id}>
                <td>{skill.label}</td>
                {headers.map((h, idx) => {
                  const rating = typeof h === 'number' ? h : idx + 1;
                  return (
                    <td key={rating} style={{ textAlign: 'center' }}>
                      <input 
                        type="radio" 
                        name={skill.id} 
                        required={isRequired}
                        checked={formData[skill.id] === rating} 
                        onChange={() => handleRatingChange(skill.id, rating)} 
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }} 
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="page-container">
      {/* Animated PDF Generation Loading Overlay */}
      {isGeneratingPdf && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000
        }}>
          <div style={{
            background: 'white', borderRadius: '24px', padding: '40px 50px', textAlign: 'center',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)', border: '1px solid #e2e8f0', maxWidth: '420px'
          }}>
            <div style={{
              width: '60px', height: '60px', borderRadius: '50%', background: '#f0fdf4', color: '#0ba355',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px auto',
              fontSize: '28px', border: '2px solid #bbf7d0'
            }}>
              📄
            </div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>
              Generating Assessment PDF...
            </h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '14px', lineHeight: '1.5' }}>
              Please wait while your report is compiled and downloaded automatically.
            </p>
          </div>
        </div>
      )}

      <div className="form-wrapper" style={{ maxWidth: '900px' }}>
        {role !== 'Assessor' && (
          <button 
            type="button" 
            onClick={() => navigate('/view-students')} 
            style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '0.95rem', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: 0 }}
          >
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back
          </button>
        )}

        <div className="form-header">
          <h1>{isEditing ? 'Edit Student Assessment' : 'Student Assessment Form'}</h1>
          <p>{isEditing ? 'Update student information and assessment scores.' : 'Enter details and complete skill assessments below.'}</p>
        </div>

        {status && (
          <div style={{ padding: '14px 18px', backgroundColor: status.startsWith('Error') ? '#fee2e2' : '#e0f2fe', color: status.startsWith('Error') ? '#dc2626' : '#0369a1', borderRadius: '12px', fontSize: '13px', fontWeight: '700', marginBottom: '20px' }}>
            {status}
          </div>
        )}

        <form onSubmit={handleSubmit} className="student-form">
          <div className="section-title">Basic Information</div>

          <div className="form-group">
            <label>Student Name <span style={{ color: 'red' }}>*</span></label>
            <input type="text" name="student_name" value={formData.student_name} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Age <span style={{ color: 'red' }}>*</span></label>
              <input type="number" name="age" value={formData.age} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Date of Birth <span style={{ color: 'red' }}>*</span></label>
              <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label>Gender <span style={{ color: 'red' }}>*</span></label>
            <div className="radio-group" style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="radio" name="gender" value="Male" checked={formData.gender === 'Male'} onChange={handleChange} required style={{ width: 'auto' }} /> Male
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input type="radio" name="gender" value="Female" checked={formData.gender === 'Female'} onChange={handleChange} required style={{ width: 'auto' }} /> Female
              </label>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Class/Grade <span style={{ color: 'red' }}>*</span></label>
              <input type="text" name="class_grade" value={formData.class_grade} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Medium <span style={{ color: 'red' }}>*</span></label>
              <input type="text" name="medium" value={formData.medium} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label>School <span style={{ color: 'red' }}>*</span></label>
            <input type="text" name="school" value={formData.school} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Parent/Guardian Name <span style={{ color: 'red' }}>*</span></label>
              <input type="text" name="parent_guardian" value={formData.parent_guardian} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Contact Number <span style={{ color: 'red' }}>*</span></label>
              <input type="text" name="contact_number" value={formData.contact_number} onChange={handleChange} required />
            </div>
          </div>

          <div className="section-title" style={{ marginTop: '2rem' }}>Development Skills</div>

          {renderRatingGrid('1. Behaviour & Attention', 'beh', [
            { id: 'beh_eye_contact', label: 'Eye Contact' },
            { id: 'beh_sitting_tolerance', label: 'Sitting Tolerance' },
            { id: 'beh_attention_concentration', label: 'Attention & Concentration' },
            { id: 'beh_following_instructions', label: 'Following Instructions' },
          ], ['Needs Full Support', 'Needs Regular support', 'Improving', 'Doing well', 'Excellent'], true)}

          {renderRatingGrid('2. Cognitive Skills', 'cog', [
            { id: 'cog_memory', label: 'Memory' },
            { id: 'cog_logical_thinking', label: 'Logical Thinking' },
            { id: 'cog_problem_solving', label: 'Problem Solving' },
            { id: 'cog_visual_perception', label: 'Visual Perception' },
            { id: 'cog_pattern_recognition', label: 'Pattern Recognition' },
          ], ['Needs Full Support', 'Needs Regular Support', 'Improving', 'Age Appropriate', 'Advanced'], true)}

          {renderRatingGrid('3. Communication Skills', 'com', [
            { id: 'com_listening', label: 'Listening' },
            { id: 'com_speaking', label: 'Speaking' },
            { id: 'com_understanding_instructions', label: 'Understanding Instructions' },
            { id: 'com_answering_questions', label: 'Answering Questions' },
            { id: 'com_social_interaction', label: 'Social Interaction' },
          ], ['Needs Full Support', 'Needs Regular Support', 'Improving', 'Communicates Well', 'Excellent Communication'], true)}

          <div className="section-title" style={{ marginTop: '2rem' }}>Academic Performance</div>

          {renderRatingGrid('4. English Language', 'eng', [
            { id: 'eng_alphabet_recognition', label: 'Alphabet Recognition' },
            { id: 'eng_phonics_awareness', label: 'Phonics Awareness' },
            { id: 'eng_reading', label: 'Reading' },
            { id: 'eng_writing', label: 'Writing' },
            { id: 'eng_dictation', label: 'Dictation' },
            { id: 'eng_vocabulary', label: 'Vocabulary' },
            { id: 'eng_sentence_formation', label: 'Sentence Formation' },
          ], null, false)}

          {renderRatingGrid('5. Malayalam', 'mal', [
            { id: 'mal_letter_recognition', label: 'Letter Recognition' },
            { id: 'mal_reading', label: 'Reading' },
            { id: 'mal_writing', label: 'Writing' },
            { id: 'mal_dictation', label: 'Dictation' },
          ], null, false)}

          {renderRatingGrid('6. Arabic', 'ara', [
            { id: 'ara_letter_recognition', label: 'Letter Recognition' },
            { id: 'ara_reading', label: 'Reading' },
            { id: 'ara_writing', label: 'Writing' },
            { id: 'ara_dictation', label: 'Dictation' },
          ], null, false)}

          {renderRatingGrid('7. Hindi', 'hin', [
            { id: 'hin_letter_recognition', label: 'Letter Recognition' },
            { id: 'hin_reading', label: 'Reading' },
            { id: 'hin_writing', label: 'Writing' },
            { id: 'hin_dictation', label: 'Dictation' },
          ], null, false)}

          {renderRatingGrid('8. Mathematics', 'math', [
            { id: 'math_number_recognition', label: 'Number Recognition' },
            { id: 'math_number_writing', label: 'Number Writing' },
            { id: 'math_counting', label: 'Counting' },
            { id: 'math_backward_counting', label: 'Backward Counting' },
            { id: 'math_before_after_numbers', label: 'Before & After Numbers' },
            { id: 'math_missing_numbers', label: 'Missing Numbers' },
            { id: 'math_addition', label: 'Addition' },
            { id: 'math_subtraction', label: 'Subtraction' },
            { id: 'math_multiplication', label: 'Multiplication' },
            { id: 'math_division', label: 'Division' },
          ], null, false)}

          <div className="section-title" style={{ marginTop: '2rem' }}>Observations & Recommendations</div>

          <div className="form-group">
            <label>Notable Strengths <span style={{ color: 'red' }}>*</span></label>
            <textarea name="strengths" value={formData.strengths} onChange={handleChange} rows="3" required />
          </div>

          <div className="form-group">
            <label>Areas Needing Improvement <span style={{ color: 'red' }}>*</span></label>
            <textarea name="areas_needing_improvement" value={formData.areas_needing_improvement} onChange={handleChange} rows="3" required />
          </div>

          <div className="form-group">
            <label>Recommended Interventions <span style={{ color: 'red' }}>*</span></label>
            <div className="checkbox-grid">
              <label><input type="checkbox" name="int_remedial_education" checked={formData.int_remedial_education} onChange={handleChange} /> Remedial Education</label>
              <label><input type="checkbox" name="int_reading_enhancement" checked={formData.int_reading_enhancement} onChange={handleChange} /> Reading Enhancement</label>
              <label><input type="checkbox" name="int_writing_development" checked={formData.int_writing_development} onChange={handleChange} /> Writing Development</label>
              <label><input type="checkbox" name="int_phonics_training" checked={formData.int_phonics_training} onChange={handleChange} /> Phonics Training</label>
              <label><input type="checkbox" name="int_number_skill_development" checked={formData.int_number_skill_development} onChange={handleChange} /> Number Skill Development</label>
              <label><input type="checkbox" name="int_cognitive_skill_training" checked={formData.int_cognitive_skill_training} onChange={handleChange} /> Cognitive Skill Training</label>
              <label><input type="checkbox" name="int_communication_skill_training" checked={formData.int_communication_skill_training} onChange={handleChange} /> Communication Skill Training</label>
              <label><input type="checkbox" name="int_behaviour_management" checked={formData.int_behaviour_management} onChange={handleChange} /> Behaviour Management</label>
              <label><input type="checkbox" name="int_parent_guidance" checked={formData.int_parent_guidance} onChange={handleChange} /> Parent Guidance</label>
              <label><input type="checkbox" name="int_iep" checked={formData.int_iep} onChange={handleChange} /> Individualized Education Plan (IEP)</label>
            </div>
          </div>

          <div className="form-group">
            <label>Overall Assessment Summary & Home Support Recommendations <span style={{ color: 'red' }}>*</span></label>
            <textarea name="overall_assessment_summary" value={formData.overall_assessment_summary} onChange={handleChange} rows="4" required />
          </div>

          <div className="section-title" style={{ marginTop: '2rem' }}>Assessor Information</div>

          <div className="form-row">
            <div className="form-group">
              <label>Assessed By <span style={{ color: 'red' }}>*</span></label>
              <input 
                type="text" 
                name="assessed_by" 
                value={formData.assessed_by} 
                onChange={handleChange} 
                list="assessors-list" 
                required 
              />
              <datalist id="assessors-list">
                {existingAssessors.map((name, index) => (
                  <option key={index} value={name} />
                ))}
              </datalist>
            </div>

            <div className="form-group">
              <label>Designation</label>
              <input type="text" name="assessor_designation" value={formData.assessor_designation} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Assessment Mode</label>
              <select name="assessment_mode" value={formData.assessment_mode} onChange={handleChange}>
                <option value="Offline">Offline</option>
                <option value="Online">Online</option>
              </select>
            </div>

            <div className="form-group">
              <label>Date of Assessment <span style={{ color: 'red' }}>*</span></label>
              <input type="date" name="assessment_date" value={formData.assessment_date} onChange={handleChange} required />
            </div>
          </div>

          <button type="submit" className="submit-btn" style={{ marginTop: '2rem' }}>
            {isEditing ? 'Update & Download Assessment PDF' : 'Submit & Download Assessment PDF'}
          </button>
        </form>
      </div>

      {/* Hidden A4 PDF Container */}
      {pdfStudent && (
        <div style={{ position: 'absolute', top: '-15000px', left: '-15000px' }}>
          <div id="pdf-report-container">
            {/* PAGE 1 */}
            <div className="pdf-page-section" style={{
              width: '210mm',
              minHeight: '297mm',
              background: '#e3e5e8ff',
              boxSizing: 'border-box',
              fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
              color: '#1e293b',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Header Background */}
              <div style={{
                position: 'absolute',
                top: '8px', left: '8px', right: '8px',
                height: '290px',
                backgroundColor: '#0ba355',
                borderRadius: '70px',
                zIndex: 0
              }}></div>

              {/* Content Container Page 1 */}
              <div style={{ position: 'relative', zIndex: 1, padding: '60px 60px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', marginBottom: '10px' }}>
                  {/* Left Side */}
                  <div>
                    <div style={{ marginLeft: '25px' }}>
                      <div style={{ fontSize: '11px', opacity: 0.9, marginBottom: '2px' }}>Assessment Date</div>
                      <div style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '15px' }}>{pdfStudent.assessment_date}</div>
                    </div>

                    <div style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.22)',
                      borderRadius: '24px',
                      padding: '25px',
                      width: '320px'
                    }}>
                      <div style={{ fontSize: '14px', opacity: 0.9 }}>Assessment For</div>
                      <div style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '10px', letterSpacing: '0.5px' }}>{pdfStudent.student_name}</div>
                      <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>Age: {pdfStudent.age} | Grade: {pdfStudent.class_grade}</div>
                      <div style={{ fontSize: '13px', opacity: 0.9 }}>Parent: {pdfStudent.parent_guardian}</div>
                    </div>
                  </div>

                  {/* Right Side */}
                  <div style={{ textAlign: 'right', marginTop: '-45px' }}>
                    <div style={{ marginBottom: '0px', marginTop: '-10px' }}>
                      <img src={logo} alt="Logo" style={{ height: '160px', objectFit: 'contain' }} />
                    </div>

                    <div style={{ marginRight: '15px', marginTop: '-15px' }}>
                      <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '2px' }}>Assessor</div>
                      <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>{pdfStudent.assessed_by || 'N/A'}</div>

                      <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '2px' }}>Mode</div>
                      <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{pdfStudent.assessment_mode}</div>
                    </div>
                  </div>
                </div>

                {/* Scores Container */}
                <div style={{
                  marginTop: '70px',
                  marginBottom: '20px',
                  padding: '0 10px'
                }}>

                  <h3 style={{ fontSize: '14px', margin: '0 0 15px 0', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <svg width="18" height="18" fill="none" stroke="#0ba355" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
                    Detailed Skill Analysis
                  </h3>

                  {renderPdfScoreGroup('1. Behaviour & Attention', [
                    { label: 'Eye Contact', value: pdfStudent.beh_eye_contact },
                    { label: 'Sitting Tolerance', value: pdfStudent.beh_sitting_tolerance },
                    { label: 'Attention', value: pdfStudent.beh_attention_concentration },
                    { label: 'Following Instructions', value: pdfStudent.beh_following_instructions }
                  ], 'behaviour', true)}

                  {renderPdfScoreGroup('2. Cognitive Skills', [
                    { label: 'Memory', value: pdfStudent.cog_memory },
                    { label: 'Logical Thinking', value: pdfStudent.cog_logical_thinking },
                    { label: 'Problem Solving', value: pdfStudent.cog_problem_solving },
                    { label: 'Visual Perception', value: pdfStudent.cog_visual_perception },
                    { label: 'Pattern Recognition', value: pdfStudent.cog_pattern_recognition }
                  ], 'cognitive', true)}

                  {renderPdfScoreGroup('3. Communication Skills', [
                    { label: 'Listening', value: pdfStudent.com_listening },
                    { label: 'Speaking', value: pdfStudent.com_speaking },
                    { label: 'Understanding', value: pdfStudent.com_understanding_instructions },
                    { label: 'Answering', value: pdfStudent.com_answering_questions },
                    { label: 'Social Interaction', value: pdfStudent.com_social_interaction }
                  ], 'communication', true)}
                </div>
              </div>
            </div>

            {/* DYNAMIC PAGES FOR ACADEMIC & STRENGTHS */}
            {(() => {
              const academicGroups = [
                {
                  title: '4. English Language',
                  items: [
                    { label: 'Alphabet Recognition', value: pdfStudent.eng_alphabet_recognition },
                    { label: 'Phonics Awareness', value: pdfStudent.eng_phonics_awareness },
                    { label: 'Reading', value: pdfStudent.eng_reading },
                    { label: 'Writing', value: pdfStudent.eng_writing },
                    { label: 'Dictation', value: pdfStudent.eng_dictation },
                    { label: 'Vocabulary', value: pdfStudent.eng_vocabulary },
                    { label: 'Sentence Formation', value: pdfStudent.eng_sentence_formation }
                  ]
                },
                {
                  title: '5. Malayalam',
                  items: [
                    { label: 'Letter Recognition', value: pdfStudent.mal_letter_recognition },
                    { label: 'Reading', value: pdfStudent.mal_reading },
                    { label: 'Writing', value: pdfStudent.mal_writing },
                    { label: 'Dictation', value: pdfStudent.mal_dictation }
                  ]
                },
                {
                  title: '6. Arabic',
                  items: [
                    { label: 'Letter Recognition', value: pdfStudent.ara_letter_recognition },
                    { label: 'Reading', value: pdfStudent.ara_reading },
                    { label: 'Writing', value: pdfStudent.ara_writing },
                    { label: 'Dictation', value: pdfStudent.ara_dictation }
                  ]
                },
                {
                  title: '7. Hindi',
                  items: [
                    { label: 'Letter Recognition', value: pdfStudent.hin_letter_recognition },
                    { label: 'Reading', value: pdfStudent.hin_reading },
                    { label: 'Writing', value: pdfStudent.hin_writing },
                    { label: 'Dictation', value: pdfStudent.hin_dictation }
                  ]
                },
                {
                  title: '8. Mathematics',
                  items: [
                    { label: 'Number Recognition', value: pdfStudent.math_number_recognition },
                    { label: 'Number Writing', value: pdfStudent.math_number_writing },
                    { label: 'Counting', value: pdfStudent.math_counting },
                    { label: 'Backward Counting', value: pdfStudent.math_backward_counting },
                    { label: 'Before & After Numbers', value: pdfStudent.math_before_after_numbers },
                    { label: 'Missing Numbers', value: pdfStudent.math_missing_numbers }
                  ]
                },
                {
                  title: 'Basic Mathematical Skills',
                  items: [
                    { label: 'Addition', value: pdfStudent.math_addition },
                    { label: 'Subtraction', value: pdfStudent.math_subtraction },
                    { label: 'Multiplication', value: pdfStudent.math_multiplication },
                    { label: 'Division', value: pdfStudent.math_division }
                  ]
                }
              ].map(g => ({ ...g, validItems: g.items.filter(i => (i.value !== null && i.value !== undefined ? i.value : -1) >= 0) }))
                .filter(g => g.validItems.length > 0);

              const pages = [];
              let currentPage = [];
              let currentHeight = 0;
              const MAX_HEIGHT = 850;

              academicGroups.forEach(g => {
                const estimatedHeight = 95 + (Math.ceil(g.validItems.length / 2) * 25);
                if (currentHeight + estimatedHeight > MAX_HEIGHT && currentPage.length > 0) {
                  pages.push(currentPage);
                  currentPage = [];
                  currentHeight = 0;
                }
                currentPage.push({ type: 'academic', data: g });
                currentHeight += estimatedHeight;
              });

              if (currentHeight + 280 > MAX_HEIGHT && currentPage.length > 0) {
                pages.push(currentPage);
                currentPage = [];
                currentHeight = 0;
              }
              currentPage.push({ type: 'strengths' });
              currentHeight += 280;

              if (currentHeight + 180 > MAX_HEIGHT && currentPage.length > 0) {
                pages.push(currentPage);
                currentPage = [];
                currentHeight = 0;
              }
              currentPage.push({ type: 'summary' });

              pages.push(currentPage);

              return pages.map((pageBlocks, pageIndex) => (
                <div key={`dynamic-page-${pageIndex}`} className="pdf-page-section" style={{
                  width: '210mm',
                  minHeight: '297mm',
                  background: '#e3e5e8ff',
                  boxSizing: 'border-box',
                  fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                  color: '#1e293b',
                  position: 'relative',
                  overflow: 'hidden',
                  padding: '40px'
                }}>
                  {pageBlocks.some(b => b.type === 'academic') && (
                    <div style={{ marginBottom: '5px' }}>
                      {pageBlocks.filter(b => b.type === 'academic').map((block, idx) => (
                        <div key={`academic-${idx}`}>
                          {renderPdfScoreGroup(block.data.title, block.data.items, 'academic', true)}
                        </div>
                      ))}
                    </div>
                  )}

                  {pageBlocks.some(b => b.type === 'strengths') && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px', marginBottom: '20px' }}>
                      <div style={{
                        background: 'rgba(255, 255, 255, 0.45)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.6)',
                        borderRadius: '16px',
                        padding: '25px'
                      }}>
                        <h4 style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 15px 0' }}>Strengths & Improvements</h4>

                        <div style={{ marginBottom: '15px' }}>
                          <div style={{ fontSize: '10px', color: '#475569', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Notable Strengths</div>
                          <div style={{ fontSize: '11px', color: '#334155', whiteSpace: 'pre-line', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>{pdfStudent.strengths || 'No specific strengths recorded.'}</div>
                        </div>

                        <div>
                          <div style={{ fontSize: '10px', color: '#475569', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Areas Needing Attention</div>
                          <div style={{ fontSize: '11px', color: '#334155', whiteSpace: 'pre-line', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>{pdfStudent.areas_needing_improvement || 'No specific areas recorded.'}</div>
                        </div>
                      </div>

                      <div style={{
                        background: 'rgba(255, 255, 255, 0.45)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.6)',
                        borderRadius: '16px',
                        padding: '25px'
                      }}>
                        <h4 style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 15px 0' }}>Action Plan / Interventions</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {[
                            { key: 'int_remedial_education', label: 'Remedial Ed.' }, { key: 'int_reading_enhancement', label: 'Reading' }, { key: 'int_writing_development', label: 'Writing' }, { key: 'int_phonics_training', label: 'Phonics' }, { key: 'int_number_skill_development', label: 'Math Skills' }, { key: 'int_cognitive_skill_training', label: 'Cognitive' }, { key: 'int_communication_skill_training', label: 'Communication' }, { key: 'int_behaviour_management', label: 'Behaviour' }, { key: 'int_parent_guidance', label: 'Parent Guidance' }, { key: 'int_iep', label: 'IEP' },
                          ].filter(int => pdfStudent[int.key]).map(int => (
                            <span key={int.key} style={{ background: '#f1f5f9', color: '#334155', padding: '6px 12px', borderRadius: '6px', fontSize: '10px', fontWeight: '600', letterSpacing: '0.5px', border: '1px solid #cbd5e1' }}>
                              ✓ {int.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {pageBlocks.some(b => b.type === 'summary') && (
                    <>
                      <div style={{
                        background: 'rgba(255, 255, 255, 0.45)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.6)',
                        borderRadius: '16px',
                        padding: '25px',
                        marginBottom: '30px'
                      }}>
                        <h4 style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 10px 0' }}>Overall Assessment Summary & Home Recommendations</h4>
                        <div style={{ fontSize: '11px', color: '#334155', whiteSpace: 'pre-line', lineHeight: '1.6' }}>{pdfStudent.overall_assessment_summary || 'Pending final review.'}</div>
                      </div>

                      <div style={{ position: 'relative', marginTop: '50px', paddingBottom: '20px' }}>
                        <div style={{
                          position: 'absolute', top: '-24px', left: '50%', transform: 'translateX(-50%)',
                          backgroundColor: '#0ba355', color: 'white', padding: '12px 50px', borderRadius: '30px',
                          fontSize: '14px', fontWeight: 'bold', zIndex: 2, borderBottom: '5px solid #055e2f',
                          boxShadow: '0 6px 12px rgba(0,0,0,0.4)'
                        }}>
                          Thank you for trusting Hide & Seek
                        </div>

                        <div style={{
                          backgroundColor: '#0ba355', color: 'white', borderRadius: '30px', padding: '25px 30px',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 1, position: 'relative'
                        }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
                            </div>
                            <div style={{ fontSize: '13px', fontWeight: 'bold' }}>hidenseek.kids</div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '2px' }}>Offline Center</div>
                            <div style={{ fontSize: '13px', fontWeight: 'bold' }}>Calicut | Narikkuni | Palolithazham | Ellettil vattoli</div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ));
            })()}

          </div>
        </div>
      )}

    </div>
  );
}

export default AssessmentForm;

