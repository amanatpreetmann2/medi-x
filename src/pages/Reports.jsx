import React, { useState, useEffect, useMemo } from "react";
import { useSelector, useDispatch } from "react-redux";
import ReportDetailsModal from "../components/ReportDetailsModal";
import RetryAlert from "../components/RetryAlert";
import {
  selectAllReports,
  selectAllVitals,
  selectReportsStatus,
  selectReportsError,
  setSearchQuery,
  fetchHealthRecords
} from "../store/slices/reportsSlice";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

import {
  Activity,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Droplets,
  Filter,
  HeartPulse,
  Info,
  Loader2,
  Search,
  FileText,
  X
} from "lucide-react";
import PageHeader from "../components/PageHeader";

function Reports({ showToast: propShowToast }) {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { showToast: contextShowToast } = useToast();
  const showToast = propShowToast || contextShowToast;

  const reports = useSelector(selectAllReports);
  const vitals = useSelector(selectAllVitals);
  const reportsStatus = useSelector(selectReportsStatus);
  const reportsError = useSelector(selectReportsError);
  const searchQuery = useSelector((state) => state.reports.searchQuery);
  const userKey = user?._id || user?.patientId || user?.id;

  const [category, setCategory] = useState("All Categories");
  const [dateRange, setDateRange] = useState("All Time");
  const [currentPage, setCurrentPage] = useState(1);

  // Selected report for details modal
  const [selectedReport, setSelectedReport] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (userKey && reportsStatus === "idle") {
      dispatch(fetchHealthRecords());
    }
  }, [userKey, reportsStatus, dispatch]);

  const latestVitals = useMemo(() => {
    const getLatest = (metricType) => {
      const list = vitals.filter((v) => v.metricType === metricType);
      return list.length ? list[list.length - 1] : null;
    };
    const bp = getLatest("bp");
    const heart = getLatest("heart");
    const glucose = getLatest("glucose");
    return {
      bp: {
        value: bp?.displayValue || user?.vitals?.bp || "120/80 mmHg",
        status: bp?.status || user?.vitals?.bpStatus || "Normal",
        isDemo: bp ? bp.isDemoData !== false : user?.vitals?.isDemoData !== false
      },
      heart: {
        value: heart?.displayValue || user?.vitals?.pulse || "72 bpm",
        status: heart?.status || "Optimal Range",
        isDemo: heart ? heart.isDemoData !== false : user?.vitals?.isDemoData !== false
      },
      glucose: {
        value: glucose?.displayValue || user?.vitals?.glucose || "95 mg/dL",
        status: glucose?.status || "Normal Fasting",
        isDemo: glucose ? glucose.isDemoData !== false : user?.vitals?.isDemoData !== false
      }
    };
  }, [vitals, user]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(reports.map((r) => r.category).filter(Boolean)));
    return ["All Categories", ...unique];
  }, [reports]);

  const activeCategory = categories.includes(category) ? category : "All Categories";

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();

    return reports.filter((report) => {
      const matchesCategory =
        activeCategory === "All Categories" || report.category === activeCategory;

      const haystack = `${report.title || ""} ${report.category || ""} ${report.doctor || ""} ${report.status || ""} ${report.date || ""} ${report.summary || ""}`.toLowerCase();
      const matchesSearch = !q || haystack.includes(q);

      let matchesDate = true;
      if (dateRange !== "All Time" && report.date) {
        const parsed = Date.parse(report.date);
        if (!Number.isNaN(parsed)) {
          const daysDiff = (now.getTime() - parsed) / (1000 * 60 * 60 * 24);
          if (dateRange === "Last 6 Months") {
            matchesDate = daysDiff <= 183;
          } else if (dateRange === "Last Year") {
            matchesDate = daysDiff <= 365;
          }
        }
      }

      return matchesCategory && matchesSearch && matchesDate;
    });
  }, [reports, activeCategory, searchQuery, dateRange]);

  // Pagination
  const reportsPerPage = 3;
  const totalPages = Math.max(1, Math.ceil(filteredReports.length / reportsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * reportsPerPage;
  const currentReports = filteredReports.slice(startIndex, startIndex + reportsPerPage);

  const changePage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    activeCategory !== "All Categories" ||
    dateRange !== "All Time";

  const handleClearFilters = () => {
    dispatch(setSearchQuery(""));
    setCategory("All Categories");
    setDateRange("All Time");
    setCurrentPage(1);
  };

  return (
    <main className="content">
      <PageHeader
        badge="Laboratory & Diagnostic Records"
        badgeIcon={FileText}
        title="My Health Records"
        subtitle="Access your laboratory results, diagnostic reports and vital sign records securely."
      />

      {reportsStatus === "loading" && reports.length === 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 16px", marginBottom: "16px", borderRadius: "10px", background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E40AF", fontSize: "13px", fontWeight: 600 }}>
          <Loader2 size={16} className="spin" />
          <span>Loading health records from MongoDB...</span>
        </div>
      )}

      <RetryAlert
        message={reportsError}
        onRetry={() => dispatch(fetchHealthRecords())}
        style={{ marginBottom: "16px" }}
      />

      {/* VITALS SUMMARY CARDS (Blood Pressure, Heart Rate, Glucose) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginBottom: "22px" }}>
        {[
          { key: "bp", label: "Blood Pressure", icon: Activity, color: "#087b82", bg: "#e6f5f4", data: latestVitals.bp },
          { key: "heart", label: "Heart Rate", icon: HeartPulse, color: "#07539a", bg: "#eaf2fc", data: latestVitals.heart },
          { key: "glucose", label: "Blood Glucose", icon: Droplets, color: "#2864a6", bg: "#f0f7ff", data: latestVitals.glucose }
        ].map((item) => {
          const IconComp = item.icon;
          return (
            <div
              key={item.key}
              style={{
                background: "var(--color-card-bg, #FFFFFF)",
                border: "1px solid var(--border, #E2E8F0)",
                borderRadius: "14px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "6px"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700, color: item.color }}>
                  <span style={{ padding: "5px", borderRadius: "8px", background: item.bg, display: "inline-flex" }}>
                    <IconComp size={15} />
                  </span>
                  {item.label}
                </span>
                {item.data.isDemo && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "#FEF3C7", color: "#92400E" }}>
                    <Info size={10} /> Demo Data
                  </span>
                )}
              </div>
              <strong style={{ fontSize: "20px", fontWeight: 800, color: "var(--text, #0F172A)" }}>
                {item.data.value}
              </strong>
              <small style={{ fontSize: "11.5px", color: "var(--muted, #64748B)" }}>
                Status: {item.data.status}
              </small>
            </div>
          );
        })}
      </div>

      {/* FILTER SECTION */}
      <div className="report-filter">
        <div>
          <label htmlFor="reports-search-input">
            Search Reports
          </label>
          <div className="report-input">
            <Search size={17} />
            <input
              id="reports-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                dispatch(setSearchQuery(e.target.value));
                setCurrentPage(1);
              }}
              placeholder="e.g. Blood work, Chest, Lipid, Dr. Sharma..."
            />
            {searchQuery && (
              <button
                type="button"
                className="report-input-clear"
                onClick={() => {
                  dispatch(setSearchQuery(""));
                  setCurrentPage(1);
                }}
                aria-label="Clear report search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="reports-category-select">
            Category
          </label>
          <div className="report-select">
            <select
              id="reports-category-select"
              value={activeCategory}
              onChange={(e) => {
                setCategory(e.target.value);
                setCurrentPage(1);
              }}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </div>
        </div>

        <div>
          <label htmlFor="reports-date-select">
            Date Range
          </label>
          <div className="report-select">
            <select
              id="reports-date-select"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All Time">All Time</option>
              <option value="Last 6 Months">Last 6 Months</option>
              <option value="Last Year">Last Year</option>
            </select>
            <ChevronDown size={16} />
          </div>
        </div>

        <button
          type="button"
          className="filter-btn"
          onClick={() => {
            if (hasActiveFilters) {
              handleClearFilters();
            } else {
              setCurrentPage(1);
            }
          }}
          title={hasActiveFilters ? "Reset search and filters" : "Apply filters"}
        >
          {hasActiveFilters ? <X size={16} /> : <Filter size={16} />}
          {hasActiveFilters ? "Reset" : "Filter"}
        </button>
      </div>

      {/* REPORT CARDS */}
      {currentReports.length === 0 ? (
        <div className="reports-empty-state">
          <FileText size={32} style={{ opacity: 0.45, marginBottom: "8px" }} />
          <h3>No matching health records</h3>
          <p>
            No laboratory or diagnostic reports match your current search
            {searchQuery ? ` "${searchQuery}"` : ""}.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              className="reports-clear-btn"
              onClick={handleClearFilters}
            >
              Clear Search & Filters
            </button>
          )}
        </div>
      ) : (
        <div className="reports">
          {currentReports.map((report) => (
            <div
              className={`report-card ${report.type || "normal-report"}`}
              key={report.id || report.title}
            >

              <div className="report-top">

                <span className="report-category">

                  <Activity size={14} />

                  {report.category}

                </span>

                <span
                  className={`report-status ${report.type}`}
                >
                  {report.status}
                </span>

              </div>


              <h3>
                {report.title}
              </h3>


              <span className="report-date">

                <Calendar size={14} />

                {report.date}

              </span>


              <div className="report-doctor">

                <small>
                  ORDERING PHYSICIAN
                </small>

                <div>

                  <div className="small-avatar">
                    {report.initials}
                  </div>

                  {report.doctor}

                </div>

              </div>


              <div className="report-actions">

                <button
                  className={
                    report.status === "PENDING"
                      ? "processing-btn"
                      : "view-report-btn"
                  }
                  onClick={() => {
                    if (report.status === "PENDING") {
                      if (showToast) {
                        showToast("This diagnostic test is currently being processed by the laboratory. Expected turnaround: 24h.", "info");
                      }
                    } else {
                      setSelectedReport(report);
                      setIsModalOpen(true);
                    }
                  }}
                  title={report.status !== "PENDING" ? "View Full Lab Report Details" : "Report is currently processing"}
                >

                  {report.status === "PENDING"
                    ? "Processing"
                    : "View Report"}

                </button>


                <button 
                  className="download-btn"
                  title="Download Report PDF"
                  onClick={() => {
                    if (showToast) {
                      showToast(`Downloading official PDF copy of ${report.title}...`, "success");
                    }
                  }}
                >

                  <Download size={17} />

                </button>

              </div>

            </div>
          ))}
        </div>
      )}

      {/* PAGINATION */}
      {filteredReports.length > 0 && (
        <div className="pagination">
          <button
            type="button"
            onClick={() => changePage(safePage - 1)}
            disabled={safePage === 1}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
            <button
              type="button"
              key={pageNum}
              className={safePage === pageNum ? "current-page" : ""}
              onClick={() => changePage(pageNum)}
            >
              {pageNum}
            </button>
          ))}

          <button
            type="button"
            onClick={() => changePage(safePage + 1)}
            disabled={safePage === totalPages}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Interactive Report Details Modal */}
      <ReportDetailsModal
        report={selectedReport}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onDownload={(rep) => {
          if (showToast) {
            showToast(`Official Lab PDF for ${rep.title} downloaded.`, 'success');
          }
        }}
      />

    </main>

  );

}

export default Reports;
