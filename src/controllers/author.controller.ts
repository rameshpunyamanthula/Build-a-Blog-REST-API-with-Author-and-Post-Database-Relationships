import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/db';

// Helper to validate email format
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Create Author
export async function createAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email } = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({
        error: { message: 'Name is required and must be a non-empty string.', status: 400 }
      });
    }

    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      return res.status(400).json({
        error: { message: 'A valid email is required.', status: 400 }
      });
    }

    const author = await prisma.author.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
      },
    });

    return res.status(201).json(author);
  } catch (error) {
    next(error);
  }
}

// List Authors
export async function listAuthors(req: Request, res: Response, next: NextFunction) {
  try {
    const authors = await prisma.author.findMany();
    return res.status(200).json(authors);
  } catch (error) {
    next(error);
  }
}

// Retrieve Author
export async function getAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const authorId = parseInt(req.params.id, 10);
    if (isNaN(authorId)) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    const author = await prisma.author.findUnique({
      where: { id: authorId },
    });

    if (!author) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    return res.status(200).json(author);
  } catch (error) {
    next(error);
  }
}

// Update Author
export async function updateAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const authorId = parseInt(req.params.id, 10);
    if (isNaN(authorId)) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    const { name, email } = req.body;

    // Check if author exists first
    const existingAuthor = await prisma.author.findUnique({
      where: { id: authorId },
    });

    if (!existingAuthor) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    const updateData: { name?: string; email?: string } = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({
          error: { message: 'Name must be a non-empty string.', status: 400 }
        });
      }
      updateData.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || !isValidEmail(email)) {
        return res.status(400).json({
          error: { message: 'A valid email is required.', status: 400 }
        });
      }
      updateData.email = email.trim().toLowerCase();
    }

    const updatedAuthor = await prisma.author.update({
      where: { id: authorId },
      data: updateData,
    });

    return res.status(200).json(updatedAuthor);
  } catch (error) {
    next(error);
  }
}

// Delete Author
export async function deleteAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const authorId = parseInt(req.params.id, 10);
    if (isNaN(authorId)) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    // Check existence to return 404 if not found (matching specification)
    const existingAuthor = await prisma.author.findUnique({
      where: { id: authorId },
    });

    if (!existingAuthor) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    await prisma.author.delete({
      where: { id: authorId },
    });

    return res.status(200).json({ message: 'Author deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

// Retrieve Author Posts (Nested Resource Route)
export async function getAuthorPosts(req: Request, res: Response, next: NextFunction) {
  try {
    const authorId = parseInt(req.params.id, 10);
    if (isNaN(authorId)) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    const author = await prisma.author.findUnique({
      where: { id: authorId },
      include: {
        posts: true,
      },
    });

    if (!author) {
      return res.status(404).json({
        error: { message: 'Author not found.', status: 404 }
      });
    }

    return res.status(200).json(author.posts);
  } catch (error) {
    next(error);
  }
}
