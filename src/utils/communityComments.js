export function appendCommunityComment(posts, postId, comment) {
  return posts.map((post) => post.id === postId
    ? { ...post, comments: [...(post.comments || []), comment] }
    : post)
}
