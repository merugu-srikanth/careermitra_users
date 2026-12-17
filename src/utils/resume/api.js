import axios from "axios";
import { API_BASE_URL } from "@/utils/api";

// Same login token the rest of the site uses (localStorage "token"), same API base.
const authHeaders = (token) => ({ headers: { Authorization: `Bearer ${token}` } });
const unwrap = (res) => res?.data?.data ?? {};

export const errorText = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || err?.message || fallback;

export const resumeApi = {
  templates: async () => unwrap(await axios.get(`${API_BASE_URL}/resume-templates`)).templates || [],
  access: async (token) => unwrap(await axios.get(`${API_BASE_URL}/user/resumes/access`, authHeaders(token))),
  list: async (token) => unwrap(await axios.get(`${API_BASE_URL}/user/resumes`, authHeaders(token))).resumes || [],
  get: async (token, id) => unwrap(await axios.get(`${API_BASE_URL}/user/resumes/${id}`, authHeaders(token))).resume,
  create: async (token, body) => unwrap(await axios.post(`${API_BASE_URL}/user/resumes`, body, authHeaders(token))).resume,
  save: async (token, id, body) => unwrap(await axios.put(`${API_BASE_URL}/user/resumes/${id}`, body, authHeaders(token))).resume,
  remove: async (token, id) => unwrap(await axios.delete(`${API_BASE_URL}/user/resumes/${id}`, authHeaders(token))),
  duplicate: async (token, id) => unwrap(await axios.post(`${API_BASE_URL}/user/resumes/${id}/duplicate`, {}, authHeaders(token))).resume,
  syncToProfile: async (token, id, body) => unwrap(await axios.post(`${API_BASE_URL}/user/resumes/${id}/sync-profile`, body, authHeaders(token))),
};
