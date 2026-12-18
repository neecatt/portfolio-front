import { useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { EducationSection } from "../../components/Admin/EducationSection";
import { ExperienceSection } from "../../components/Admin/ExperienceSection";
import { Overview, TAdminTab } from "../../components/Admin/Overview";
import { ProjectsSection } from "../../components/Admin/ProjectsSection";
import { PasskeysSection } from "../../components/Admin/PasskeysSection";
import { ResumeSection } from "../../components/Admin/ResumeSection";
import { ToastProvider, TLoad } from "../../components/Admin/ui";
import { useCollection } from "../../components/Admin/useCollection";
import { useAuth } from "../../context/AuthContext";
import { apiService } from "../../services/api.service";
import { passkeyService } from "../../services/passkey.service";
import "./Admin.css";

const TABS: { id: TAdminTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "resume", label: "Résumé" },
  { id: "passkeys", label: "Passkeys" },
];

const isTab = (value: string | null): value is TAdminTab =>
  TABS.some((tab) => tab.id === value);

// Stable fetchers, so each collection loads once.
const fetchProjects = () => apiService.getProjects();
const fetchExperiences = () => apiService.getExperiences();
const fetchEducation = () => apiService.getEducation();
const fetchResumes = () => apiService.getResumes();
const fetchPasskeys = () => passkeyService.list();

const countLabel = (load: TLoad<unknown>) =>
  load.status === "ready" ? String(load.items.length) : null;

const Admin = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const tabParam = params.get("tab");
  const active: TAdminTab = isTab(tabParam) ? tabParam : "overview";

  const projects = useCollection(fetchProjects, "Projects");
  const experiences = useCollection(fetchExperiences, "Experience");
  const education = useCollection(fetchEducation, "Education");
  const resumes = useCollection(fetchResumes, "The résumé");
  const passkeys = useCollection(fetchPasskeys, "Passkeys");

  const tabHref = useCallback(
    (tab: TAdminTab, extra?: string) =>
      `/admin?tab=${tab}${extra ? `&${extra}` : ""}`,
    []
  );

  const counts: Partial<Record<TAdminTab, string | null>> = {
    projects: countLabel(projects.load),
    experience: countLabel(experiences.load),
    education: countLabel(education.load),
    passkeys: countLabel(passkeys.load),
  };

  const signOut = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <ToastProvider>
      <div className="admin">
        <aside className="admin-rail">
          <p className="admin-rail-title mono">
            <span className="admin-rail-dot" aria-hidden="true" /> Control room
          </p>
          <nav aria-label="Admin sections">
            <ul className="admin-tabs">
              {TABS.map((tab, index) => (
                <li key={tab.id}>
                  <Link
                    to={tabHref(tab.id)}
                    className="admin-tab"
                    aria-current={active === tab.id ? "page" : undefined}
                  >
                    <span className="admin-tab-index mono">{String(index + 1).padStart(2, "0")}</span>
                    <span className="admin-tab-label">{tab.label}</span>
                    {counts[tab.id] && <span className="admin-tab-count mono">{counts[tab.id]}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <button type="button" className="admin-signout mono" onClick={signOut}>
            Sign out
          </button>
        </aside>

        <main className="admin-main">
          {active === "overview" && (
            <Overview
              projects={projects}
              experiences={experiences}
              education={education}
              resumes={resumes}
              tabHref={tabHref}
            />
          )}
          {active === "projects" && <ProjectsSection key={params.get("new") ?? "list"} projects={projects} />}
          {active === "experience" && <ExperienceSection experiences={experiences} />}
          {active === "education" && <EducationSection education={education} />}
          {active === "resume" && <ResumeSection resumes={resumes} />}
          {active === "passkeys" && <PasskeysSection passkeys={passkeys} />}
        </main>
      </div>
    </ToastProvider>
  );
};

export default Admin;
