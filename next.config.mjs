/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: false // turn to false

	// async rewrites() {
	//     return [
	//       {
	//         source: '/socket.io/:path*',
	//         destination: '/api/socket',
	//       },
	//     ];
	//   },
};

export default nextConfig;
