/* Tanımsız site yolları → 404 sayfası */
import { notFound } from 'next/navigation';

export default function UnknownPage() {
  notFound();
}
