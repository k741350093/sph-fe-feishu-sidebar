export const money = (fen) => (fen / 100).toFixed(2);
export const date = (value) => value ? value.replace("T", " ").slice(0, 19) : "—";
export const number = (value) => value.toLocaleString("zh-CN");
