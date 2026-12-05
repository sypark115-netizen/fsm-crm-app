import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 상위 폴더(fsm-crm-app)의 lockfile 때문에 루트 추론이 흔들리지 않도록 고정
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
