<div align="center">

# 📝 Exam Portal

<p>A full-stack online examination platform supporting Student and Admin roles.</p>

<!-- start modtion -->
<p>
    <img src="https://img.shields.io/badge/REACT-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="Read.js">
    <img src="https://img.shields.io/badge/NODE.JS-18+-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
    <img src="https://img.shields.io/badge/EXPRESS-4-000000?style=for-the-badge&logo=express&logoColor=white" alt"Express">
    <img src="https://img.shields.io/badge/TYPESCRIPT-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt"TypeScript">
    <img src="https://img.shields.io/badge/MONGODB-7-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt"MongoDB">
    <img src="https://img.shields.io/badge/MYSQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt"MySQL">
    <img src="https://img.shields.io/badge/TAILWINDCSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt"TaiwindCSS">
    <img src="https://img.shields.io/badge/VITE-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt"Vite">
</p>
<!-- end modification -->
</div>

---

## Project Description

### Introduction

The Online Examination System is a full-stack web application that lets institutions conduct and manage assessments entirely through the browser. Students can browse available exams, attempt timed multiple-choice tests, and immediately review their results with per-question feedback and explanations. Administrators get a dedicated dashboard to author new exams, manage the question bank, monitor student performance, and inspect aggregated statistics — all without touching a database directly.

The application runs a React 19 single-page frontend served by an Express backend. Answer evaluation happens server-side, so correct option indices are never exposed to the client during an active attempt. Persistence is handled through a three-tier database strategy: the system connects to MySQL or a real MongoDB cluster when credentials are supplied, and falls back to a durable JSON file store when neither is configured, making it runnable out of the box with zero infrastructure setup.

---

### Objectives

1. **Deliver a secure, role-based examination platform** — separate authentication flows and protected routes for students and administrators ensure each role can only access the actions it is authorised for, with passwords stored as bcrypt hashes and answer keys kept exclusively on the server.

2. **Enable end-to-end exam lifecycle management for administrators** — admins can create exams with configurable duration, pass threshold, per-question point values, and explanations, then track every student attempt through real-time statistics covering pass rates, average scores, and unique participant counts.

3. **Provide students with an informative, timed assessment experience** — students take exams under a countdown timer, submit answers, and immediately receive a detailed result breakdown showing correct answers, their own selections, points awarded per question, and the explanation for each answer.

4. **Support flexible database backends without code changes** — the data layer transparently switches between MySQL, MongoDB Atlas, and an integrated file-based store driven purely by environment variables, so the system deploys to local machines, cloud VMs, or Vercel with no application-level modifications.

---

### Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Animations** | Motion (Framer Motion) |
| **Icons** | Lucide React |
| **Build Tool** | Vite 6 |
| **Backend** | Node.js, Express 4 |
| **Language** | TypeScript (ESM, tsx runtime) |
| **Authentication** | bcryptjs (password hashing) |
| **Primary Database** | MongoDB (mongodb driver v7) |
| **Alternate Database** | MySQL 8 (mysql2 driver) |
| **Fallback Store** | JSON file store (zero-config, local/Vercel `/tmp`) |
| **Deployment** | Vercel (vercel.json configured) |
