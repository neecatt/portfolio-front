import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from "axios";
import { TProject } from "../types/project.type";
import { TJob } from "../types/job.type";
import { TEducation } from "../types/education.type";
import { TProfile } from "../types/profile.type";
import { TResume } from "../types/resume.type";
import { clearSession, readSession } from "./session";

export interface IHttpService {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T, D>(url: string, data: D, config?: AxiosRequestConfig): Promise<T>;
  patch<T, D>(url: string, data: D, config?: AxiosRequestConfig): Promise<T>;
  delete(url: string, config?: AxiosRequestConfig): Promise<void>;
}

export interface IApiService {
  getProjects(): Promise<TProject[]>;
  createProject(project: TProject): Promise<TProject>;
  updateProject(id: string, project: TProject): Promise<TProject>;
  patchProject(id: number, patch: Partial<TProject>): Promise<TProject>;
  deleteProject(id: string): Promise<void>;
  getExperiences(): Promise<TJob[]>;
  createExperience(experience: TJob): Promise<TJob>;
  updateExperience(id: string, experience: TJob): Promise<TJob>;
  updateExperienceOrder(id: string, sortOrder: number): Promise<TJob>;
  deleteExperience(id: string): Promise<void>;
  getEducation(): Promise<TEducation[]>;
  createEducation(education: TEducation): Promise<TEducation>;
  updateEducation(id: number, education: TEducation): Promise<TEducation>;
  deleteEducation(id: number): Promise<void>;
  getResumes(): Promise<TResume[]>;
  createResume(link: string): Promise<TResume>;
  updateResumeUrl(id: string, url: string): Promise<void>;
  getResumeUrl(id: string): Promise<{ link: string }>;
  uploadResume(id: string, file: File): Promise<{ link: string }>;
  getProfile(): Promise<TProfile>;
  updateProfile(profile: Partial<TProfile>): Promise<TProfile>;
  addProjectMedia(id: string, media: { key: string; altText?: string; kind?: string; sortOrder?: number }): Promise<any>;
  deleteProjectMedia(id: string, mediaId: string): Promise<void>;
}

/** The URL if it is http(s), else undefined. */
export const safeLink = (value: string | null | undefined): string | undefined => {
  if (!value) return undefined;
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:" ? value : undefined;
  } catch {
    return undefined;
  }
};

/** An API failure with the HTTP status and the backend's own message. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly detail: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class HttpService implements IHttpService {
  protected readonly api: AxiosInstance;

  constructor(baseURL: string) {
    this.api = axios.create({
      baseURL,
      headers: {
        "Content-Type": "application/json",
      },
    });
  }

  private handleError(error: any, message: string): never {
    console.error(`${message}:`, error);
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      const detail =
        (axiosError.response?.data as { message?: string })?.message || axiosError.message;
      throw new ApiError(`${message}: ${detail}`, axiosError.response?.status ?? null, detail);
    }
    throw error;
  }

  public async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    try {
      const response = await this.api.get<T>(url, config);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch data from ${url}`);
    }
  }

  async post<T, D>(
    url: string,
    data: D,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.api.post<T>(url, data, config);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to create data at ${url}`);
    }
  }

  async patch<T, D>(
    url: string,
    data: D,
    config?: AxiosRequestConfig
  ): Promise<T> {
    try {
      const response = await this.api.patch<T>(url, data, config);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to update data at ${url}`);
    }
  }

  async delete(url: string, config?: AxiosRequestConfig): Promise<void> {
    try {
      await this.api.delete(url, config);
    } catch (error) {
      this.handleError(error, `Failed to delete data at ${url}`);
    }
  }
}

export class ApiService extends HttpService implements IApiService {
  constructor() {
    super(import.meta.env.VITE_APP_API_URL);
    this.api.interceptors.request.use((config) => {
      if (config.data instanceof FormData) {
        config.headers['Content-Type'] = 'multipart/form-data';
      }
      const session = readSession();
      if (session) {
        config.headers.Authorization = `Bearer ${session.token}`;
      }
      return config;
    });
    // A rejected admin token means the session is over: sign out everywhere.
    this.api.interceptors.response.use(undefined, (error: unknown) => {
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401 &&
        error.config?.headers?.Authorization
      ) {
        clearSession();
      }
      return Promise.reject(error);
    });
  }

  /**
   * Project links end up in hrefs on the public site, so anything that isn't
   * an http(s) URL (a `javascript:` link, say) is dropped here, in one place.
   * The backend refuses such links too; this covers rows saved before that.
   */
  public async getProjects(): Promise<TProject[]> {
    const projects = await this.get<TProject[]>("/projects");
    return projects.map((project) => ({
      ...project,
      githubLink: safeLink(project.githubLink),
      websiteLink: safeLink(project.websiteLink),
    }));
  }

  async createProject(project: TProject): Promise<TProject> {
    return this.post<TProject, TProject>("/projects", project);
  }

  async updateProject(id: string, project: TProject): Promise<TProject> {
    return this.patch<TProject, TProject>(`/projects/${id}`, project);
  }


  /** Sends only the given fields, e.g. `{ featured }` or `{ sortOrder }`. */
  async patchProject(id: number, patch: Partial<TProject>): Promise<TProject> {
    return this.patch<TProject, Partial<TProject>>(`/projects/${id}`, patch);
  }

  async deleteProject(id: string): Promise<void> {
    return this.delete(`/projects/${id}`);
  }

  public async getExperiences(): Promise<TJob[]> {
    return this.get<TJob[]>("/experience");
  }

  async createExperience(experience: TJob): Promise<TJob> {
    return this.post<TJob, TJob>("/experience", experience);
  }

  async updateExperience(id: string, experience: TJob): Promise<TJob> {
    return this.patch<TJob, TJob>(`/experience/${id}`, experience);
  }

  async updateExperienceOrder(id: string, sortOrder: number): Promise<TJob> {
    return this.patch<TJob, { sortOrder: number }>(`/experience/${id}`, { sortOrder });
  }

  async deleteExperience(id: string): Promise<void> {
    return this.delete(`/experience/${id}`);
  }

  public async getEducation(): Promise<TEducation[]> {
    return this.get<TEducation[]>("/education");
  }

  async createEducation(education: TEducation): Promise<TEducation> {
    return this.post<TEducation, TEducation>("/education", education);
  }

  async updateEducation(id: number, education: TEducation): Promise<TEducation> {
    return this.patch<TEducation, TEducation>(`/education/${id}`, education);
  }

  async deleteEducation(id: number): Promise<void> {
    return this.delete(`/education/${id}`);
  }

  public async getResumes(): Promise<TResume[]> {
    return this.get<TResume[]>("/resume");
  }

  async createResume(link: string): Promise<TResume> {
    return this.post<TResume, { link: string }>("/resume", { link });
  }

  async updateResumeUrl(id: string, url: string): Promise<void> {
    return this.patch<void, { link: string }>(`/resume/${id}`, { link: url });
  }

  public async getResumeUrl(id: string): Promise<{ link: string }> {
    return this.get<{ link: string }>(`/resume/${id}`);
  }

  public async uploadResume(id: string, file: File): Promise<{ link: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.post<{ link: string }, FormData>(`/resume/${id}/upload`, formData);
  }

  public async getProfile(): Promise<TProfile> {
    return this.get<TProfile>("/profile");
  }

  public async updateProfile(profile: Partial<TProfile>): Promise<TProfile> {
    return this.patch<TProfile, Partial<TProfile>>("/profile", profile);
  }

  public async addProjectMedia(id: string, media: { key: string; altText?: string; kind?: string; sortOrder?: number }) {
    return this.post(`/projects/${id}/media`, media);
  }

  public async deleteProjectMedia(id: string, mediaId: string): Promise<void> {
    return this.delete(`/projects/${id}/media/${mediaId}`);
  }
}

export const apiService = new ApiService();
