import request from "@/utils/request";

export function listCollectionConfigs(params) {
    return request({ url: "/collection-configs", method: "get", params });
}

// 按数据表查询采集配置
export function getCollectionConfigByTable({ baseToken, tableId }) {
    const params = { baseToken, tableId };
    return request({ url: "/collection-configs/by-table", method: "get", params });
}

// 保存采集配置：有 id 为更新，没有为新建
export function saveCollectionConfig(configId, config) {
    if (configId)
        return request({ url: `/collection-configs/${configId}`, method: "put", data: config });
    return request({ url: "/collection-configs", method: "post", data: config });
}

export function deleteCollectionConfig(configId) {
    return request({ url: `/collection-configs/${configId}`, method: "delete" });
}
