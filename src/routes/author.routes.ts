import { Router } from 'express';
import {
  createAuthor,
  listAuthors,
  getAuthor,
  updateAuthor,
  deleteAuthor,
  getAuthorPosts,
} from '../controllers/author.controller';

const router = Router();

router.post('/', createAuthor);
router.get('/', listAuthors);
router.get('/:id', getAuthor);
router.put('/:id', updateAuthor);
router.delete('/:id', deleteAuthor);
router.get('/:id/posts', getAuthorPosts);

export default router;
