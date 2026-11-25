import request from "@/utils/request";

export function listScheduledTasks() {
  return request({ url: "/tasks", method: "get" });
}

export function deleteScheduledTask(id) {
  return request({ url: `/tasks/${id}`, method: "delete" });
}

export function getSchedule(taskId) {
  return request({ url: `/tasks/${taskId}`, method: "get" });
}

export function saveSchedule(taskId, data) {
  return taskId
    ? request({ url: `/tasks/${taskId}`, method: "put", data })
    : request({ url: "/tasks", method: "post", data });
}
