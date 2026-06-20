import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/db';

// Create Post
export async function createPost(req: Request, res: Response, next: NextFunction) {
  try {
    const { title, content, author_id } = req.body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({
        error: { message: 'Title is required and must be a non-empty string.', status: 400 }
      });
    }

    if (!content || typeof content !== 'string' || content.trim() === '') {
      return res.status(400).json({
        error: { message: 'Content is required and must be a non-empty string.', status: 400 }
      });
    }

    if (author_id === undefined || author_id === null) {
      return res.status(400).json({
        error: { message: 'Author ID is required.', status: 400 }
      });
    }

    // Parse author_id (supporting both number and numeric string)
    const parsedAuthorId = typeof author_id === 'number' ? author_id : parseInt(String(author_id), 10);
    if (isNaN(parsedAuthorId)) {
      return res.status(400).json({
        error: { message: 'Author ID must be a valid integer.', status: 400 }
      });
    }

    // Check if the author exists to maintain referential integrity
    const authorExists = await prisma.author.findUnique({
      where: { id: parsedAuthorId },
    });

    if (!authorExists) {
      return res.status(400).json({
        error: { message: 'Author does not exist', status: 400 }
      });
    }

    const post = await prisma.post.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        author_id: parsedAuthorId,
      },
    });

    return res.status(201).json(post);
  } catch (error) {
    next(error);
  }
}

// List Posts (with Eager Loading and filtering)
export async function listPosts(req: Request, res: Response, next: NextFunction) {
  try {
    const authorIdQuery = req.query.author_id;
    let filterCondition = {};

    if (authorIdQuery !== undefined) {
      const parsedAuthorId = typeof authorIdQuery === 'number' 
        ? authorIdQuery 
        : parseInt(String(authorIdQuery), 10);
      
      if (isNaN(parsedAuthorId)) {
        return res.status(400).json({
          error: { message: 'Invalid author_id query parameter.', status: 400 }
        });
      }
      filterCondition = { author_id: parsedAuthorId };
    }

    // Eager load nested author data (name, email) in a single optimized lookup
    const posts = await prisma.post.findMany({
      where: filterCondition,
      include: {
        author: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    return res.status(200).json(posts);
  } catch (error) {
    next(error);
  }
}

// Retrieve Post (with Eager Loading)
export async function getPost(req: Request, res: Response, next: NextFunction) {
  try {
    const postId = parseInt(req.params.id, 10);
    if (isNaN(postId)) {
      return res.status(404).json({
        error: { message: 'Post not found.', status: 404 }
      });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    if (!post) {
      return res.status(404).json({
        error: { message: 'Post not found.', status: 404 }
      });
    }

    return res.status(200).json(post);
  } catch (error) {
    next(error);
  }
}

// Update Post
export async function updatePost(req: Request, res: Response, next: NextFunction) {
  try {
    const postId = parseInt(req.params.id, 10);
    if (isNaN(postId)) {
      return res.status(404).json({
        error: { message: 'Post not found.', status: 404 }
      });
    }

    const { title, content } = req.body;

    // Check if post exists
    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!existingPost) {
      return res.status(404).json({
        error: { message: 'Post not found.', status: 404 }
      });
    }

    const updateData: { title?: string; content?: string } = {};

    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({
          error: { message: 'Title must be a non-empty string.', status: 400 }
        });
      }
      updateData.title = title.trim();
    }

    if (content !== undefined) {
      if (typeof content !== 'string' || content.trim() === '') {
        return res.status(400).json({
          error: { message: 'Content must be a non-empty string.', status: 400 }
        });
      }
      updateData.content = content.trim();
    }

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: updateData,
    });

    return res.status(200).json(updatedPost);
  } catch (error) {
    next(error);
  }
}

// Delete Post
export async function deletePost(req: Request, res: Response, next: NextFunction) {
  try {
    const postId = parseInt(req.params.id, 10);
    if (isNaN(postId)) {
      return res.status(404).json({
        error: { message: 'Post not found.', status: 404 }
      });
    }

    // Check if post exists to return 404
    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!existingPost) {
      return res.status(404).json({
        error: { message: 'Post not found.', status: 404 }
      });
    }

    await prisma.post.delete({
      where: { id: postId },
    });

    return res.status(200).json({ message: 'Post deleted successfully.' });
  } catch (error) {
    next(error);
  }
}
