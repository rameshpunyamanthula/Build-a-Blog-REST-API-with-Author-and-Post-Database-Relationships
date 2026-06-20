import { Router } from 'express';
import {
  createPost,
  listPosts,
  getPost,
  updatePost,
  deletePost,
} from '../controllers/post.controller';

const router = Router();

router.post('/', createPost);
router.get('/', listPosts);
router.get('/:id', getPost);
router.put('/:id', updatePost);
router.delete('/:id', deletePost);

export default router;
