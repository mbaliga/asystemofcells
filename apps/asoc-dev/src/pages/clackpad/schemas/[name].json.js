// The Clackpad schemas already name these addresses as their $id. Served from the SDK's own copies, so they can't drift.
import extension from '../../../../../../extensions/sdk/schemas/extension.schema.json'
import catalog from '../../../../../../extensions/sdk/schemas/catalog.schema.json'
import theme from '../../../../../../extensions/sdk/schemas/theme.schema.link.json'
const all = { 'extension.schema': extension, 'catalog.schema': catalog, 'theme.schema.link': theme }
export const getStaticPaths = () => Object.keys(all).map((name) => ({ params: { name } }))
export const GET = ({ params }) => new Response(JSON.stringify(all[params.name], null, 2) + '\n', { headers: { 'content-type': 'application/schema+json' } })
