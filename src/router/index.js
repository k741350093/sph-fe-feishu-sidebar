import { createRouter, createWebHashHistory } from "vue-router";
import Home from "@/views/home/index.vue";
import Plans from "@/views/Plans.vue";
export default createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: "/", name: "home", component: Home },
        { path: "/plans", name: "plans", component: Plans },
        { path: "/tasks", name: "tasks", redirect: to => ({ path: "/", query: to.query }) },
        { path: "/:pathMatch(.*)*", redirect: "/" },
    ],
});
