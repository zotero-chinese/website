import type { BlogPost } from './blog-posts.ts'
import { blogPostsLoader } from './blog-posts.ts'

declare const data: BlogPost[]
export { data }

export default blogPostsLoader
