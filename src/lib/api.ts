import axios from "axios";

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://16-179-67-52.sslip.io/api").replace(/\/+$/, "");
const API_BASE_URL = RAW_API_BASE.endsWith("/api") ? RAW_API_BASE : `${RAW_API_BASE}/api`;

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT to every call as instructed
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercept 401/403 unauthorized on auth-protected dashboard/user endpoints
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url: string = error.config?.url || "";
    const isAuthProtectedDashboardCall =
      url === "/repos" ||
      url.startsWith("/dashboard/") ||
      url.startsWith("/user/") ||
      url.startsWith("/discussions");

    if (status === 401 || (status === 403 && isAuthProtectedDashboardCall)) {
      localStorage.removeItem("token");
      localStorage.removeItem("mygit_user");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("mygit:auth-invalid"));
      }
    }
    return Promise.reject(error);
  }
);

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  id: number;
  username: string;
  email: string;
}

export interface RepositoryItem {
  id: number;
  name: string;
  description: string;
  isPrivate: boolean;
  ownerId?: number;
  ownerUsername: string;
  forkedFrom?: string;
  starsCount?: number;
  forksCount?: number;
  createdAt: string;
  updatedAt: string;
}

export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>("/auth/login", { email, password });
    localStorage.setItem("token", res.data.token);
    localStorage.setItem("mygit_user", JSON.stringify(res.data));
    return res.data;
  },

  register: async (username: string, email: string, password: string): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>("/auth/register", { username, email, password });
    localStorage.setItem("token", res.data.token);
    localStorage.setItem("mygit_user", JSON.stringify(res.data));
    return res.data;
  },

  getMe: async (): Promise<AuthUser> => {
    const res = await api.get<AuthUser>("/auth/me");
    return res.data;
  },

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("mygit_user");
  },

  getToken: () => {
    return typeof window !== "undefined" ? localStorage.getItem("token") : null;
  },

  getStoredUser: (): AuthResponse | null => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem("mygit_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};

export const repoApi = {
  list: async (): Promise<RepositoryItem[]> => {
    const res = await api.get<RepositoryItem[]>("/repos");
    return res.data;
  },

  create: async (data: { name: string; description?: string; isPrivate?: boolean }): Promise<RepositoryItem> => {
    const res = await api.post<RepositoryItem>("/repos", data);
    return res.data;
  },

  get: async (name: string): Promise<RepositoryItem> => {
    const res = await api.get<RepositoryItem>(`/repos/${encodeURIComponent(name)}`);
    return res.data;
  },

  getByOwner: async (owner: string, name: string): Promise<RepositoryItem> => {
    const res = await api.get<RepositoryItem>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`);
    return res.data;
  },

  searchPublic: async (q = ""): Promise<any[]> => {
    const res = await api.get<any[]>(`/repos/public`, { params: { q } });
    return res.data;
  },

  delete: async (name: string): Promise<void> => {
    await api.delete(`/repos/${encodeURIComponent(name)}`);
  },

  getStarStatus: async (name: string): Promise<{ starred: boolean; starCount: number }> => {
    const res = await api.get<{ starred: boolean; starCount: number }>(`/repos/${encodeURIComponent(name)}/star`);
    return res.data;
  },

  toggleStar: async (name: string): Promise<{ starred: boolean; starCount: number }> => {
    const res = await api.post<{ starred: boolean; starCount: number }>(`/repos/${encodeURIComponent(name)}/star`);
    return res.data;
  },

  fork: async (name: string): Promise<RepositoryItem> => {
    const res = await api.post<RepositoryItem>(`/repos/${encodeURIComponent(name)}/fork`);
    return res.data;
  },

  update: async (name: string, data: { name?: string; description?: string }): Promise<RepositoryItem> => {
    const res = await api.patch<RepositoryItem>(`/repos/${encodeURIComponent(name)}`, data);
    return res.data;
  },

  updateVisibility: async (name: string, isPrivate: boolean): Promise<RepositoryItem> => {
    const res = await api.patch<RepositoryItem>(`/repos/${encodeURIComponent(name)}/visibility`, { isPrivate });
    return res.data;
  },

  transfer: async (name: string, newOwnerUsername: string): Promise<RepositoryItem> => {
    const res = await api.post<RepositoryItem>(`/repos/${encodeURIComponent(name)}/transfer`, { newOwnerUsername });
    return res.data;
  },

  upsertFile: async (
    name: string,
    payload: { path: string; content: string; branch?: string; message?: string }
  ): Promise<{ path: string; branch: string; commitSha: string; blobSha: string }> => {
    const res = await api.post(`/repos/${encodeURIComponent(name)}/files`, payload);
    return res.data;
  },

  chat: async (
    owner: string,
    name: string,
    payload: {
      message: string;
      branch?: string;
      activeFilePath?: string;
      activeFileContent?: string;
    }
  ): Promise<{
    reply: string;
    reasoning: string;
    reasoningSeconds: number;
    steps: Array<{
      id: string;
      title: string;
      state: "running" | "done" | "error";
      durationMs?: number;
      detail?: string;
    }>;
    model: string;
  }> => {
    const res = await api.post(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/chat`, payload);
    return res.data;
  },

  listDeployments: async (owner: string, name: string): Promise<any[]> => {
    const res = await api.get(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/deployments`);
    return res.data;
  },

  triggerDeployment: async (owner: string, name: string, branch = "main"): Promise<{ deployment: any; logs: any[] }> => {
    const res = await api.post(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/deployments`, { branch });
    return res.data;
  },

  getDeploymentLogs: async (id: number | string): Promise<{ deployment: any; logs: any[] }> => {
    const res = await api.get(`/deployments/${id}/logs`);
    return res.data;
  },

  getPullRequest: async (owner: string, name: string, number: number | string): Promise<any> => {
    const res = await api.get(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls/${number}`);
    return res.data;
  },

  mergePullRequest: async (owner: string, name: string, number: number | string): Promise<any> => {
    const res = await api.post(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls/${number}/merge`);
    return res.data;
  },

  commentPullRequest: async (owner: string, name: string, number: number | string, commentText: string): Promise<any> => {
    const res = await api.post(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls/${number}/comments`, { commentText });
    return res.data;
  },

  listEnvVars: async (
    owner: string,
    name: string
  ): Promise<Array<{ id: number; key: string; value: string; secret: boolean; updatedAt: string }>> => {
    const res = await api.get(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/env`);
    return res.data;
  },

  upsertEnvVars: async (
    owner: string,
    name: string,
    payload: { key?: string; value?: string; envText?: string; secret?: boolean }
  ): Promise<Array<{ id: number; key: string; value: string; secret: boolean; updatedAt: string }>> => {
    const res = await api.put(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/env`, payload);
    return res.data;
  },

  deleteEnvVar: async (owner: string, name: string, key: string): Promise<void> => {
    await api.delete(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/env/${encodeURIComponent(key)}`);
  },
};

export const dashboardApi = {
  getSummary: async (): Promise<any> => {
    const res = await api.get("/dashboard/summary");
    return res.data;
  },

  updateProfile: async (data: {
    fullName?: string;
    bio?: string;
    location?: string;
    website?: string;
  }): Promise<any> => {
    const res = await api.patch("/user/profile", data);
    return res.data;
  },

  listTokens: async (): Promise<any[]> => {
    const res = await api.get("/user/tokens");
    return res.data;
  },

  createToken: async (data: { name: string; expires?: string; scopes?: string }): Promise<any> => {
    const res = await api.post("/user/tokens", data);
    return res.data;
  },

  deleteToken: async (id: number | string): Promise<void> => {
    await api.delete(`/user/tokens/${id}`);
  },

  listSshKeys: async (): Promise<any[]> => {
    const res = await api.get("/user/ssh-keys");
    return res.data;
  },

  addSshKey: async (data: { title: string; publicKey: string }): Promise<any> => {
    const res = await api.post("/user/ssh-keys", data);
    return res.data;
  },

  deleteSshKey: async (id: number | string): Promise<void> => {
    await api.delete(`/user/ssh-keys/${id}`);
  },

  listDiscussions: async (): Promise<any[]> => {
    const res = await api.get("/discussions");
    return res.data;
  },

  createDiscussion: async (data: { title: string; body?: string; category?: string }): Promise<any> => {
    const res = await api.post("/discussions", data);
    return res.data;
  },

  listDiscussionComments: async (id: number | string): Promise<any[]> => {
    const res = await api.get(`/discussions/${id}/comments`);
    return res.data;
  },

  addDiscussionComment: async (id: number | string, body: string): Promise<any> => {
    const res = await api.post(`/discussions/${id}/comments`, { body });
    return res.data;
  },

  updateSettings: async (data: {
    emailOnPr?: boolean;
    emailOnMention?: boolean;
    weeklyDigest?: boolean;
  }): Promise<any> => {
    const res = await api.patch("/user/settings", data);
    return res.data;
  },

  deleteAccount: async (): Promise<void> => {
    await api.delete("/user");
  },

  markAllNotificationsRead: async (keys: string[]): Promise<void> => {
    await api.post("/user/notifications/read-all", { keys });
  },

  markNotificationRead: async (key: string): Promise<void> => {
    await api.post(`/user/notifications/${encodeURIComponent(key)}/read`);
  },

  muteNotification: async (key: string): Promise<void> => {
    await api.post(`/user/notifications/${encodeURIComponent(key)}/mute`);
  },

  importRepo: async (data: { url: string; name?: string; isPrivate?: boolean }): Promise<any> => {
    const res = await api.post("/repos/import", data);
    return res.data;
  },

  updatePinnedRepos: async (repoNames: string[]): Promise<{ pinnedRepos: string[] }> => {
    const res = await api.put("/user/pinned-repos", { repoNames });
    return res.data;
  },

  listSessions: async (): Promise<
    Array<{
      id: number;
      userAgent: string;
      ipAddress: string;
      createdAt: string;
      lastActiveAt: string;
      current: boolean;
    }>
  > => {
    const res = await api.get("/user/sessions");
    return res.data;
  },

  revokeSession: async (id: number | string): Promise<void> => {
    await api.delete(`/user/sessions/${id}`);
  },

  getLeaderboard: async (): Promise<
    Array<{
      rank: number;
      username: string;
      fullName: string;
      reposCount: number;
      publicReposCount: number;
      commitsCount: number;
      starsCount: number;
      score: number;
      trend: number;
      points: number[];
    }>
  > => {
    const res = await api.get("/leaderboard");
    return res.data;
  },

  createIssue: async (
    repoName: string,
    data: { title: string; description?: string; labels?: string }
  ): Promise<any> => {
    const res = await api.post(`/repos/${encodeURIComponent(repoName)}/issues`, data);
    return res.data;
  },

  createPullRequest: async (
    repoName: string,
    data: { title: string; description?: string; sourceBranch?: string; targetBranch?: string }
  ): Promise<any> => {
    const res = await api.post(`/repos/${encodeURIComponent(repoName)}/pulls`, data);
    return res.data;
  },
};

export interface AiReviewCommentItem {
  id: number;
  reviewId: number;
  filePath: string;
  lineNumber: number;
  severity: "critical" | "warning" | "suggestion" | string;
  category: string;
  title: string;
  body: string;
  originalSnippet?: string;
  suggestedCode?: string;
  status: "OPEN" | "RESOLVED" | "DISMISSED" | "APPLIED" | string;
  replyText?: string;
  createdAt: string;
}

export interface AiReviewItem {
  id: number;
  pullRequestId: number;
  repositoryId: number;
  qualityScore: number;
  summary: string;
  risks: string;
  modelUsed: string;
  tokensUsed: number;
  strictness: string;
  triggeredBy: string;
  createdAt: string;
  comments: AiReviewCommentItem[];
}

export interface AiRepoSettingsItem {
  repositoryId: number;
  enabled: boolean;
  autoReviewOnPr: boolean;
  strictness: "relaxed" | "balanced" | "strict" | string;
  ignoredPaths: string;
}

export const aiReviewApi = {
  listPrReviews: async (owner: string, repoName: string, prNumber: number): Promise<AiReviewItem[]> => {
    const res = await api.get<AiReviewItem[]>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/pulls/${prNumber}/ai-reviews`
    );
    return res.data;
  },

  triggerReview: async (owner: string, repoName: string, prNumber: number): Promise<AiReviewItem> => {
    const res = await api.post<AiReviewItem>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/pulls/${prNumber}/ai-reviews`
    );
    return res.data;
  },

  updateCommentStatus: async (
    commentId: number,
    payload: { status?: string; replyText?: string }
  ): Promise<AiReviewCommentItem> => {
    const res = await api.post<AiReviewCommentItem>(`/ai-reviews/comments/${commentId}/status`, payload);
    return res.data;
  },

  applySuggestion: async (
    commentId: number
  ): Promise<{ status: string; commitSha: string; filePath: string }> => {
    const res = await api.post(`/ai-reviews/comments/${commentId}/apply`);
    return res.data;
  },

  getSettings: async (owner: string, repoName: string): Promise<AiRepoSettingsItem> => {
    const res = await api.get<AiRepoSettingsItem>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/ai-settings`
    );
    return res.data;
  },

  updateSettings: async (
    owner: string,
    repoName: string,
    data: Partial<AiRepoSettingsItem>
  ): Promise<AiRepoSettingsItem> => {
    const res = await api.put<AiRepoSettingsItem>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/ai-settings`,
      data
    );
    return res.data;
  },

  getRecentReviews: async (): Promise<{
    reviews: AiReviewItem[];
    totalReviews: number;
    totalTokensUsed: number;
  }> => {
    const res = await api.get("/ai-reviews/recent");
    return res.data;
  },
};

export interface WhiteboardItem {
  id: number;
  title: string;
  sceneJson?: string;
  favorite: boolean;
  shareToken: string;
  sharePermission: "NONE" | "VIEW" | "EDIT";
  ownerUsername: string;
  repositoryId: number | null;
  repositoryName: string | null;
  pullRequestId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface WhiteboardVersionItem {
  id: number;
  whiteboardId: number;
  sceneJson: string;
  savedByUsername: string;
  label: string;
  createdAt: string;
}

export const whiteboardApi = {
  list: async (): Promise<WhiteboardItem[]> => {
    const res = await api.get("/whiteboards");
    return res.data;
  },
  listForRepo: async (owner: string, repoName: string): Promise<WhiteboardItem[]> => {
    const res = await api.get(`/whiteboards/repo/${owner}/${repoName}`);
    return res.data;
  },
  listForPr: async (prId: number): Promise<WhiteboardItem[]> => {
    const res = await api.get(`/whiteboards/pr/${prId}`);
    return res.data;
  },
  create: async (payload: {
    title?: string;
    sceneJson?: string;
    repositoryId?: number | null;
    pullRequestId?: number | null;
  }): Promise<WhiteboardItem> => {
    const res = await api.post("/whiteboards", payload);
    return res.data;
  },
  getById: async (id: number): Promise<WhiteboardItem> => {
    const res = await api.get(`/whiteboards/${id}`);
    return res.data;
  },
  getByShareToken: async (token: string): Promise<WhiteboardItem> => {
    const res = await api.get(`/whiteboards/share/${token}`);
    return res.data;
  },
  update: async (
    id: number,
    payload: {
      title?: string;
      sceneJson?: string;
      favorite?: boolean;
      sharePermission?: "NONE" | "VIEW" | "EDIT";
      repositoryId?: number | null;
      pullRequestId?: number | null;
      saveVersion?: boolean;
      versionLabel?: string;
    },
  ): Promise<WhiteboardItem> => {
    const res = await api.put(`/whiteboards/${id}`, payload);
    return res.data;
  },
  updateByShareToken: async (
    token: string,
    payload: {
      title?: string;
      sceneJson?: string;
      saveVersion?: boolean;
      versionLabel?: string;
    },
  ): Promise<WhiteboardItem> => {
    const res = await api.put(`/whiteboards/share/${encodeURIComponent(token)}`, payload);
    return res.data;
  },
  duplicate: async (id: number): Promise<WhiteboardItem> => {
    const res = await api.post(`/whiteboards/${id}/duplicate`);
    return res.data;
  },
  remove: async (id: number): Promise<{ deleted: boolean }> => {
    const res = await api.delete(`/whiteboards/${id}`);
    return res.data;
  },
  listVersions: async (id: number): Promise<WhiteboardVersionItem[]> => {
    const res = await api.get(`/whiteboards/${id}/versions`);
    return res.data;
  },
  restoreVersion: async (id: number, versionId: number): Promise<WhiteboardItem> => {
    const res = await api.post(`/whiteboards/${id}/versions/${versionId}/restore`);
    return res.data;
  },
};

export interface MeetingRoomItem {
  id: number;
  roomCode: string;
  title: string;
  hostUsername: string;
  repositoryId: number | null;
  repositoryName: string | null;
  waitingRoomEnabled: boolean;
  locked: boolean;
  status: "ACTIVE" | "ENDED";
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  participants: string[];
}

export const meetingApi = {
  list: async (): Promise<MeetingRoomItem[]> => {
    const res = await api.get("/meetings");
    return res.data;
  },
  listForRepo: async (owner: string, repoName: string): Promise<MeetingRoomItem[]> => {
    const res = await api.get(`/meetings/repo/${owner}/${repoName}`);
    return res.data;
  },
  create: async (payload: {
    title?: string;
    repositoryId?: number | null;
    repositoryName?: string | null;
    waitingRoomEnabled?: boolean;
  }): Promise<MeetingRoomItem> => {
    const res = await api.post("/meetings", payload);
    return res.data;
  },
  getByCode: async (roomCode: string): Promise<MeetingRoomItem> => {
    const res = await api.get(`/meetings/${encodeURIComponent(roomCode)}`);
    return res.data;
  },
  toggleLock: async (roomCode: string, locked?: boolean): Promise<MeetingRoomItem> => {
    const res = await api.post(`/meetings/${encodeURIComponent(roomCode)}/lock`, locked === undefined ? {} : { locked });
    return res.data;
  },
  toggleWaitingRoom: async (roomCode: string, enabled?: boolean): Promise<MeetingRoomItem> => {
    const res = await api.post(`/meetings/${encodeURIComponent(roomCode)}/waiting-room`, enabled === undefined ? {} : { enabled });
    return res.data;
  },
  end: async (roomCode: string): Promise<MeetingRoomItem> => {
    const res = await api.post(`/meetings/${encodeURIComponent(roomCode)}/end`);
    return res.data;
  },
  recordParticipant: async (roomCode: string, username: string): Promise<MeetingRoomItem> => {
    const res = await api.post(`/meetings/${encodeURIComponent(roomCode)}/record-participant`, { username });
    return res.data;
  },
  remove: async (roomCode: string): Promise<{ deleted: boolean }> => {
    const res = await api.delete(`/meetings/${encodeURIComponent(roomCode)}`);
    return res.data;
  },
};

export type CollaboratorRole = "READ" | "WRITE" | "ADMIN";

export interface CollaboratorItem {
  id: number;
  repositoryId: number;
  repoName: string;
  ownerUsername: string;
  isPrivate: boolean;
  description?: string | null;
  userId: number;
  username: string;
  email: string;
  invitedByUsername: string;
  role: CollaboratorRole;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  createdAt: string;
  updatedAt: string;
}

export interface CollaborateOverview {
  sharedRepos: CollaboratorItem[];
  incomingInvites: CollaboratorItem[];
  outgoingCollaborators: CollaboratorItem[];
}

export const collaborateApi = {
  getOverview: async (): Promise<CollaborateOverview> => {
    const res = await api.get("/collaborate/overview");
    return res.data;
  },
  listForRepo: async (
    owner: string,
    repoName: string,
  ): Promise<{ myRole: string; collaborators: CollaboratorItem[] }> => {
    const res = await api.get(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/collaborators`);
    return res.data;
  },
  invite: async (
    owner: string,
    repoName: string,
    usernameOrEmail: string,
    role: CollaboratorRole,
  ): Promise<CollaboratorItem> => {
    const res = await api.post(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/collaborators`,
      { usernameOrEmail, role },
    );
    return res.data;
  },
  updateRole: async (
    owner: string,
    repoName: string,
    collabId: number,
    role: CollaboratorRole,
  ): Promise<CollaboratorItem> => {
    const res = await api.patch(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/collaborators/${collabId}`,
      { role },
    );
    return res.data;
  },
  remove: async (
    owner: string,
    repoName: string,
    collabId: number,
  ): Promise<{ deleted: boolean }> => {
    const res = await api.delete(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/collaborators/${collabId}`,
    );
    return res.data;
  },
  respondToInvite: async (
    inviteId: number,
    action: "ACCEPT" | "DECLINE",
  ): Promise<CollaboratorItem> => {
    const res = await api.post(`/collaborate/invites/${inviteId}/respond`, { action });
    return res.data;
  },
};

export interface NotionPageDTO {
  id: number;
  title: string;
  icon?: string | null;
  cover?: string | null;
  favorite: boolean;
  fullWidth: boolean;
  blocksJson: string;
  updatedAt?: string | null;
}

export const notionApi = {
  list: async (): Promise<NotionPageDTO[]> => {
    const res = await api.get("/notion-pages");
    return res.data;
  },
  create: async (payload: Partial<NotionPageDTO>): Promise<NotionPageDTO> => {
    const res = await api.post("/notion-pages", payload);
    return res.data;
  },
  update: async (id: number, payload: Partial<NotionPageDTO>): Promise<NotionPageDTO> => {
    const res = await api.put(`/notion-pages/${id}`, payload);
    return res.data;
  },
  delete: async (id: number): Promise<{ deleted: boolean }> => {
    const res = await api.delete(`/notion-pages/${id}`);
    return res.data;
  },
};
