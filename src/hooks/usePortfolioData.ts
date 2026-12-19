import { useEffect, useState } from "react";
import { apiService } from "../services/api.service";
import { TProject } from "../types/project.type";
import { TJob } from "../types/job.type";
import { TEducation } from "../types/education.type";

export type TRemote<T> = {
  data: T;
  loading: boolean;
  error: string | null;
};

const useRemoteList = <T,>(
  load: () => Promise<T[]>,
  errorMessage: string
): TRemote<T[]> => {
  const [state, setState] = useState<TRemote<T[]>>({
    data: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch(() => {
        if (!cancelled) setState({ data: [], loading: false, error: errorMessage });
      });
    return () => {
      cancelled = true;
    };
  }, [load, errorMessage]);

  return state;
};

const loadProjects = () => apiService.getProjects();
const loadExperiences = () => apiService.getExperiences();
const loadEducation = () => apiService.getEducation();

/** Published projects in the API's order (sortOrder, then id). */
export const useProjects = (): TRemote<TProject[]> => {
  const state = useRemoteList(loadProjects, "Projects couldn't be loaded right now.");
  return {
    ...state,
    data: state.data.filter((project) => project.published !== false),
  };
};

export const useExperiences = (): TRemote<TJob[]> =>
  useRemoteList(loadExperiences, "Experience couldn't be loaded right now.");

/** Current studies first, then newest first (the API's order). */
export const useEducation = (): TRemote<TEducation[]> =>
  useRemoteList(loadEducation, "Education couldn't be loaded right now.");

export const techName = (tech: TProject["techStack"][number]): string =>
  typeof tech === "string" ? tech : tech.name;

export const categoryName = (category: TProject["category"]): string =>
  typeof category === "string" ? category : category.name;

export const isAiProject = (project: TProject): boolean =>
  categoryName(project.category) === "AI";

/** Featured projects first; the API's order (sortOrder, then id) within each group. */
export const featuredFirst = (projects: TProject[]): TProject[] =>
  [...projects].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
