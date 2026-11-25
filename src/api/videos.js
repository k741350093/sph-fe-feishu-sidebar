import request from "@/utils/request";

// 批量采集视频，耗时与批量大小相关，不设超时
export function collectVideos(inputs) {
    const data = { inputs };
    return request({ url: "/videos/collect", method: "post", data, timeout: 0 });
}
