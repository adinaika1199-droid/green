export function appendCommunityComment(posts, postId, comment) {
  return posts.map((post) => post.id === postId
    ? { ...post, comments: [...(post.comments || []), comment] }
    : post)
}

export function removeCommunityComment(posts, postId, commentId) {
  return posts.map((post) => post.id === postId
    ? { ...post, comments: (post.comments || []).filter((comment) => comment.id !== commentId) }
    : post)
}
