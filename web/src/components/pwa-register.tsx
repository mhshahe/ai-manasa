"use client";

import { useEffect } from "react";

// تسجيل عامل الخدمة (Service Worker) لتشغيل التطبيق من الشاشة الرئيسية والعمل دون اتصال
// في الصفحات المحفوظة. لا يعمل في وضع التطوير.
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // فشل التسجيل لا يؤثر على استخدام المنصة.
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);
  return null;
}
