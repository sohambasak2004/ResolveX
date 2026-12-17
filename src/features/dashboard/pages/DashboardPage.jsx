import { useState } from "react";
import DashboardIcon from "../../../components/dashboard/DashboardIcon.jsx";
import DashboardSidebar from "../../../components/dashboard/DashboardSidebar.jsx";
import DashboardTopbar from "../../../components/dashboard/DashboardTopbar.jsx";
import EmptyCases from "../../../components/dashboard/EmptyCases.jsx";
import StatCard from "../../../components/dashboard/StatCard.jsx";
import useRequireSession from "../../auth/hooks/useRequireSession.js";
import "../../../styles/dashboard.css";

const routeInfo = {
  "/dashboard": "Dashboard",
  "/cases": "My Cases",
  "/disputes/new": "New Dispute",
  "/profile": "Profile",
};

function ProfileContent({ user }) {
  return (
    <section className="profile-card">
      <h2>Your profile</h2>
      <dl>
        <div>
          <dt>Full name</dt>
          <dd>{user?.fullName || "—"}</dd>
        </div>
        <div>
          <dt>Email address</dt>
          <dd>{user?.email || "—"}</dd>
        </div>
        <div>
          <dt>Account role</dt>
          <dd>{user?.role || "CUSTOMER"}</dd>
        </div>
      </dl>
    </section>
  );
}

function NewDisputeContent({ onBack }) {
  return (
    <section className="notice-card">
      <span className="empty-case-icon">
        <DashboardIcon name="plus" />
      </span>
      <h2>New dispute</h2>
      <p>
        Dispute submission is not connected yet. Once the case API is available,
        you’ll be able to submit and track a dispute here.
      </p>
      <button className="dashboard-secondary-button" onClick={onBack}>
        Back to dashboard
      </button>
    </section>
  );
}

export default function DashboardPage() {
  const { user, loading, error } = useRequireSession();
  const [newDisputeOpen, setNewDisputeOpen] = useState(false);
  const path = window.location.pathname;
  const title = routeInfo[path] || "Dashboard";

  if (loading || (!user && !error))
    return (
      <div className="dashboard-loading" role="status">
        Loading your dashboard…
      </div>
    );

  return (
    <div className="dashboard-shell">
      <DashboardSidebar currentPath={path} />
      <div className="dashboard-main">
        <DashboardTopbar title={title} user={user} />
        {error ? (
          <main className="dashboard-content">
            <section className="dashboard-error">
              <h2>We couldn’t load your account</h2>
              <p>{error}</p>
              <button
                className="dashboard-secondary-button"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </section>
          </main>
        ) : path === "/profile" ? (
          <main className="dashboard-content">
            <ProfileContent user={user} />
          </main>
        ) : path === "/disputes/new" ? (
          <main className="dashboard-content">
            <NewDisputeContent
              onBack={() => window.location.assign("/dashboard")}
            />
          </main>
        ) : (
          <main className="dashboard-content">
            <div className="dashboard-heading-row">
              <div>
                <h2>
                  {path === "/cases"
                    ? "Your cases"
                    : `Welcome back${user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}`}
                </h2>
                <p>
                  {path === "/cases"
                    ? "Review the status and latest updates on your disputes."
                    : "Here's an overview of your disputes."}
                </p>
              </div>
              <a className="dashboard-primary-button" href="/disputes/new">
                <DashboardIcon name="plus" />
                New Dispute
              </a>
            </div>
            {path !== "/cases" && (
              <div className="stats-grid">
                <StatCard
                  label="Open Cases"
                  value="0"
                  detail="Currently being handled"
                />
                <StatCard
                  label="Awaiting Your Response"
                  value="0"
                  detail="Needs your attention"
                />
                <StatCard
                  label="Recently Updated"
                  value="0"
                  detail="In the last 7 days"
                />
              </div>
            )}
            <EmptyCases onNewDispute={() => setNewDisputeOpen(true)} />
          </main>
        )}
      </div>
      {newDisputeOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setNewDisputeOpen(false);
          }}
        >
          <section
            className="dashboard-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-dispute-title"
          >
            <button
              className="modal-close"
              aria-label="Close"
              onClick={() => setNewDisputeOpen(false)}
            >
              <DashboardIcon name="close" />
            </button>
            <span className="empty-case-icon">
              <DashboardIcon name="plus" />
            </span>
            <h2 id="new-dispute-title">New dispute</h2>
            <p>
              Dispute submission is not connected yet. You’ll be able to submit
              and track a dispute here when the case API is available.
            </p>
            <button
              className="dashboard-secondary-button"
              onClick={() => setNewDisputeOpen(false)}
            >
              Close
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
