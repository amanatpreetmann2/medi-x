import React, { useState, useMemo } from 'react';
import { HeartPulse, ShieldCheck, Plus, X, Info } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { selectHealthTrends, addHealthRecord } from '../store/slices/reportsSlice';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEFAULT_TRENDS = {
  heart: {
    title: 'Heart Rate',
    unit: 'bpm',
    status: 'Optimal Range',
    color: '#07539a',
    lightBg: '#eaf2fc',
    points: [68, 74, 71, 78, 72, 70, 72],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  },
  bp: {
    title: 'Blood Pressure',
    unit: 'mmHg',
    status: 'Normal',
    color: '#087b82',
    lightBg: '#e6f5f4',
    points: [118, 122, 119, 124, 120, 118, 120],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  },
  glucose: {
    title: 'Blood Glucose',
    unit: 'mg/dL',
    status: 'Normal Fasting',
    color: '#2864a6',
    lightBg: '#f0f7ff',
    points: [92, 98, 94, 99, 95, 93, 95],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  },
  steps: {
    title: 'Daily Activity',
    unit: 'steps',
    status: 'Daily Goal Met',
    color: '#10b981',
    lightBg: '#ecfdf5',
    points: [7200, 8100, 9300, 7900, 8450, 10200, 8450],
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  }
};

export default function HealthChart() {
  const dispatch = useDispatch();
  const trends = useSelector(selectHealthTrends);
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [activeMetric, setActiveMetric] = useState('heart'); // 'heart' | 'bp' | 'glucose' | 'steps'
  const [showLogForm, setShowLogForm] = useState(false);
  const [readingValue, setReadingValue] = useState('');
  const [diastolicValue, setDiastolicValue] = useState('80');
  const [isSaving, setIsSaving] = useState(false);

  const metricsData = useMemo(() => {
    const built = {};
    for (const key of Object.keys(DEFAULT_TRENDS)) {
      const base = DEFAULT_TRENDS[key];
      const dbRecords = trends?.[key] || [];

      if (dbRecords.length > 0) {
        const points = dbRecords.map((r) => Number(r.value) || 0);
        const labels = dbRecords.map((r, i) => r.label || `D${i + 1}`);
        const latest = dbRecords[dbRecords.length - 1];
        const avgNum = Math.round(points.reduce((a, b) => a + b, 0) / points.length);
        const isDemo = dbRecords.every((r) => r.isDemoData !== false);

        let currentDisplay = latest.displayValue || `${latest.value} ${base.unit}`;
        if (key === 'bp' && latest.systolic && latest.diastolic) {
          currentDisplay = `${latest.systolic} / ${latest.diastolic}`;
        } else if (key === 'steps') {
          currentDisplay = `${Number(latest.value).toLocaleString()} steps`;
        }

        const avgText =
          key === 'bp'
            ? `${avgNum} mmHg Systolic Avg`
            : key === 'steps'
              ? `${avgNum.toLocaleString()} steps/day average`
              : `${avgNum} ${base.unit} weekly average`;

        built[key] = {
          ...base,
          points: points.length >= 2 ? points : [points[0], points[0]],
          labels: labels.length >= 2 ? labels : [labels[0], labels[0]],
          current: currentDisplay,
          status: latest.status || base.status,
          avg: avgText,
          isDemoData: isDemo
        };
      } else {
        const fallbackCurrent =
          key === 'heart'
            ? user?.vitals?.pulse || '72 bpm'
            : key === 'bp'
              ? user?.vitals?.bp?.split(' ')?.[0] || '120 / 80'
              : key === 'glucose'
                ? user?.vitals?.glucose || '95 mg/dL'
                : '8,450 steps';
        const avgNum = Math.round(base.points.reduce((a, b) => a + b, 0) / base.points.length);

        built[key] = {
          ...base,
          current: fallbackCurrent,
          avg:
            key === 'bp'
              ? `${avgNum} mmHg Systolic Avg`
              : key === 'steps'
                ? `${avgNum.toLocaleString()} steps/day average`
                : `${avgNum} ${base.unit} weekly average`,
          isDemoData: true
        };
      }
    }
    return built;
  }, [trends, user]);

  const current = metricsData[activeMetric];

  const handleLogReading = async (e) => {
    e.preventDefault();
    const num = Number(readingValue);
    if (!Number.isFinite(num) || num <= 0) {
      showToast('Please enter a valid positive measurement.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const payload =
        activeMetric === 'bp'
          ? {
              recordType: 'vital',
              metricType: 'bp',
              systolic: num,
              diastolic: Number(diastolicValue) || 80
            }
          : {
              recordType: 'vital',
              metricType: activeMetric,
              value: num
            };

      await dispatch(addHealthRecord(payload)).unwrap();
      await refreshProfile();
      setReadingValue('');
      setShowLogForm(false);
      showToast(`${current.title} reading saved to MongoDB.`, 'success');
    } catch (err) {
      showToast(err || 'Failed to save vital measurement.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // SVG Line Chart Coordinate Generator
  const generateSvgPoints = (dataPoints) => {
    const width = 500;
    const height = 140;
    const padding = 20;
    const minVal = Math.min(...dataPoints) * 0.9;
    const maxVal = Math.max(...dataPoints) * 1.1;
    const range = maxVal - minVal || 1;

    return dataPoints.map((val, idx) => {
      const x =
        dataPoints.length === 1
          ? width / 2
          : padding + (idx / (dataPoints.length - 1)) * (width - padding * 2);
      const y = height - padding - ((val - minVal) / range) * (height - padding * 2);
      return { x, y, val };
    });
  };

  const svgCoords = generateSvgPoints(current.points);
  const pathD = svgCoords.reduce((acc, pt, i) => (
    i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`
  ), '');

  const areaD = `${pathD} L ${svgCoords[svgCoords.length - 1].x} 140 L ${svgCoords[0].x} 140 Z`;

  return (
    <div className="health-chart-widget" style={{
      background: 'white',
      border: '1px solid #d5dbe6',
      borderRadius: '16px',
      padding: '24px',
      margin: '24px 0',
      boxShadow: '0 4px 15px rgba(0,0,0,0.04)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <HeartPulse size={22} color="#07539a" />
            <h2 style={{ fontSize: '20px', color: '#102a43', margin: 0 }}>Vitals & Health Trends</h2>
            {current.isDemoData && (
              <span
                title="Sample demonstration trend values stored for evaluation"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: '#FEF3C7',
                  color: '#92400E'
                }}
              >
                <Info size={11} /> Sample Demo Data
              </span>
            )}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#626a78' }}>
            Weekly monitoring & database-backed patient analytics
          </p>
        </div>

        {/* Tab Controls + Log Reading Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '6px', background: '#f6f8fc', padding: '4px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            {[
              { id: 'heart', label: 'Heart Rate' },
              { id: 'bp', label: 'Blood Pressure' },
              { id: 'glucose', label: 'Glucose' },
              { id: 'steps', label: 'Activity' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveMetric(tab.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: activeMetric === tab.id ? '#07539a' : 'transparent',
                  color: activeMetric === tab.id ? 'white' : '#454c58',
                  fontWeight: activeMetric === tab.id ? 600 : 500,
                  fontSize: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowLogForm(!showLogForm)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: showLogForm ? '#eff6ff' : '#ffffff',
              color: '#07539a',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {showLogForm ? <X size={14} /> : <Plus size={14} />}
            {showLogForm ? 'Close' : 'Log Reading'}
          </button>
        </div>
      </div>

      {showLogForm && (
        <form
          onSubmit={handleLogReading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            padding: '12px 14px',
            marginBottom: '16px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px'
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>
            New {current.title}:
          </span>
          <input
            type="number"
            required
            min="1"
            placeholder={activeMetric === 'bp' ? 'Systolic (e.g. 120)' : `Value (${current.unit})`}
            value={readingValue}
            onChange={(e) => setReadingValue(e.target.value)}
            style={{
              padding: '7px 10px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '12.5px',
              width: '150px'
            }}
          />
          {activeMetric === 'bp' && (
            <input
              type="number"
              required
              min="1"
              placeholder="Diastolic (e.g. 80)"
              value={diastolicValue}
              onChange={(e) => setDiastolicValue(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '12.5px',
                width: '150px'
              }}
            />
          )}
          <button
            type="submit"
            disabled={isSaving}
            style={{
              padding: '7px 14px',
              borderRadius: '8px',
              border: 'none',
              background: '#07539a',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 700,
              cursor: isSaving ? 'wait' : 'pointer'
            }}
          >
            {isSaving ? 'Saving...' : 'Save to DB'}
          </button>
        </form>
      )}

      {/* Main Metric Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '20px' }}>
        <div style={{ padding: '14px', background: current.lightBg, borderRadius: '12px', border: `1px solid ${current.color}25` }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: current.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {current.title}
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#102a43', marginTop: '4px' }}>
            {current.current}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px', fontSize: '11px', color: '#087b82', fontWeight: 600 }}>
            <ShieldCheck size={14} /> {current.status}
          </div>
        </div>

        <div style={{ padding: '14px', background: '#f8fafe', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ fontSize: '11px', color: '#626a78', fontWeight: 600 }}>Weekly Average</span>
          <div style={{ fontSize: '15px', fontWeight: 700, color: '#102a43', marginTop: '4px' }}>
            {current.avg}
          </div>
        </div>
      </div>

      {/* Interactive SVG Trend Chart */}
      <div style={{ position: 'relative', width: '100%', height: '160px', overflow: 'hidden' }}>
        <svg viewBox="0 0 500 140" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <defs>
            <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={current.color} stopOpacity="0.25" />
              <stop offset="100%" stopColor={current.color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Background Grid Lines */}
          <line x1="20" y1="30" x2="480" y2="30" stroke="#f1f5f9" strokeDasharray="4" />
          <line x1="20" y1="70" x2="480" y2="70" stroke="#f1f5f9" strokeDasharray="4" />
          <line x1="20" y1="110" x2="480" y2="110" stroke="#f1f5f9" strokeDasharray="4" />

          {/* Fill Area */}
          <path d={areaD} fill="url(#chartGrad)" />

          {/* Smooth Trend Line */}
          <path d={pathD} fill="none" stroke={current.color} strokeWidth="3" strokeLinecap="round" />

          {/* Interactive Data Points */}
          {svgCoords.map((pt, i) => (
            <g key={i}>
              <circle cx={pt.x} cy={pt.y} r="5" fill="white" stroke={current.color} strokeWidth="3" />
              <text x={pt.x} y="138" textAnchor="middle" fill="#626a78" fontSize="10" fontWeight="600">
                {current.labels[i]}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
