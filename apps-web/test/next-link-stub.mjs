import { createElement } from 'react';

export default function Link({ href, className, children }) {
  return createElement('a', { href, className }, children);
}
