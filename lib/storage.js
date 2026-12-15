// Only fixed labels leave the server. Private Render hosts don't encode the region.
function describeStorage(host, certificateName, renderRegion) {
  const render = /^(?:dpg-[a-z0-9-]+|\*)\.(frankfurt|oregon|ohio|virginia|singapore)-postgres\.render\.com$/i;
  const external = render.exec(host);
  if (external) return { provider: 'Render', storage: external[1].toLowerCase() };
  if (/^dpg-[a-z0-9-]+$/i.test(host)) {
    const region = render.exec(certificateName)?.[1] || renderRegion;
    // A private Render Postgres connection must be in the same region as the web service.
    return { provider: 'Render', storage: /^(frankfurt|oregon|ohio|virginia|singapore)$/.test(region) ? region : 'postgres' };
  }
  const neon = /\.([a-z]+-[a-z]+-\d)\.aws\.neon\.tech$/i.exec(host);
  const supabase = /^aws-\d+-([a-z]+-[a-z]+-\d)\.pooler\.supabase\.com$/i.exec(host);
  if (neon || supabase) {
    const aws = { 'eu-central-1':'frankfurt', 'us-east-1':'virginia', 'us-east-2':'ohio', 'us-west-2':'oregon', 'ap-southeast-1':'singapore' };
    return { provider: neon ? 'Neon' : 'Supabase', storage: aws[(neon || supabase)[1]] || 'postgres' };
  }
  return { provider: null, storage: 'postgres' };
}
// Only the pinned deployment with a private, same-region database can opt in automatically.
// The country is corroborating evidence for the Frankfurt blueprint, not a database lookup.
describeStorage.frankfurt = function (storage, deployment) {
  return deployment?.matchesBlueprint === true && deployment.serviceCountry === 'DE' &&
    (storage === 'postgres' || storage === 'frankfurt');
};
module.exports = describeStorage;
