// Metadados do recurso protegido (RFC 9728): diz ao Claude que o login do /mcp é feito pelo Supabase
export default function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).json({
    resource: `https://${host}/mcp`,
    authorization_servers: [`${process.env.VITE_SUPABASE_URL}/auth/v1`],
    bearer_methods_supported: ['header'],
    resource_name: 'MK Ads Sistema',
  });
}
