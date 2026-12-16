/** @type {import('next').NextConfig} */
const nextConfig = {
  // 가짜 데이터 모드(NEXT_PUBLIC_USE_MOCK=true)에서도 이동장벽은 실제 데이터를 쓴다: 운영 서버 목록을 대신 받아 온다
  async rewrites() {
    if (process.env.NEXT_PUBLIC_USE_MOCK !== "true") return [];
    const real = process.env.REAL_API_BASE_URL || "https://gilchingu.duckdns.org";
    return [{ source: "/real-api/:path*", destination: `${real}/api/:path*` }];
  },
};

export default nextConfig;
