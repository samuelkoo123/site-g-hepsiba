
import { Inquiry, Resource, GuestbookEntry, Testimony, Sponsorship, CalendarEvent } from './types';
import { firestore } from './src/lib/firebase';
import { 
  collection, 
  getDocs, 
  setDoc, 
  doc, 
  deleteDoc, 
  query, 
  orderBy,
  Timestamp
} from 'firebase/firestore';

const isFirebaseConfigured = !!import.meta.env.VITE_FIREBASE_API_KEY;

const getCollectionName = (type: string) => {
  switch(type) {
    case 'inquiry': return 'inquiries';
    case 'resource': return 'resources';
    case 'guestbook': return 'guestbook';
    case 'testimony': return 'testimonies';
    case 'sponsorship': return 'sponsorships';
    case 'calendar': return 'calendar_events';
    default: return type;
  }
};

export const db = {
  async save(type: 'inquiry' | 'resource' | 'guestbook' | 'testimony' | 'sponsorship' | 'calendar', payload: any): Promise<boolean> {
    if (!isFirebaseConfigured) {
      // Fallback to local API for development/preview
      try {
        const data = {
          id: payload.id || Math.random().toString(36).substr(2, 9),
          date: payload.date || new Date().toISOString().split('T')[0],
          ...payload
        };
        const response = await fetch('/api/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dbCategory: type, ...data })
        });
        return response.ok;
      } catch (e) {
        console.error('Local Save Error:', e);
        return false;
      }
    }

    try {
      const collectionName = getCollectionName(type);
      const id = payload.id || Math.random().toString(36).substr(2, 9);
      const date = payload.date || new Date().toISOString().split('T')[0];
      
      const data = {
        ...payload,
        id,
        date,
        updatedAt: Timestamp.now()
      };

      await setDoc(doc(firestore, collectionName, id), data);
      return true;
    } catch (e) {
      console.error('Firebase Save Error:', e);
      return false;
    }
  },

  async getAll(): Promise<{
    inquiries: Inquiry[],
    resources: Resource[],
    guestbook: GuestbookEntry[],
    testimonies: Testimony[],
    sponsorships: Sponsorship[],
    calendarEvents: CalendarEvent[]
  }> {
    if (!isFirebaseConfigured) {
      // Fallback to local API
      try {
        const response = await fetch('/api/data');
        if (!response.ok) throw new Error('Failed to fetch data');
        return await response.json();
      } catch (e) {
        console.error('Local Fetch Error:', e);
        return {
          inquiries: [],
          resources: [],
          guestbook: [],
          testimonies: [],
          sponsorships: [],
          calendarEvents: []
        };
      }
    }

    try {
      const collections = [
        { key: 'inquiries', name: 'inquiries', order: 'date', dir: 'desc' },
        { key: 'resources', name: 'resources', order: 'date', dir: 'desc' },
        { key: 'guestbook', name: 'guestbook', order: 'date', dir: 'desc' },
        { key: 'testimonies', name: 'testimonies', order: 'date', dir: 'desc' },
        { key: 'sponsorships', name: 'sponsorships', order: 'date', dir: 'desc' },
        { key: 'calendarEvents', name: 'calendar_events', order: 'date', dir: 'asc' }
      ];

      const results: any = {};

      for (const col of collections) {
        const q = query(collection(firestore, col.name), orderBy(col.order, col.dir as any));
        const snapshot = await getDocs(q);
        results[col.key] = snapshot.docs.map(doc => doc.data());
      }

      return results as any;
    } catch (e) {
      console.error('Firebase Fetch Error:', e);
      return {
        inquiries: [],
        resources: [],
        guestbook: [],
        testimonies: [],
        sponsorships: [],
        calendarEvents: []
      };
    }
  },

  async delete(type: string, id: string): Promise<boolean> {
    if (!isFirebaseConfigured) {
      // Fallback to local API
      try {
        const response = await fetch('/api/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, type })
        });
        return response.ok;
      } catch (e) {
        console.error('Local Delete Error:', e);
        return false;
      }
    }

    try {
      const collectionName = getCollectionName(type);
      await deleteDoc(doc(firestore, collectionName, id));
      return true;
    } catch (e) {
      console.error('Firebase Delete Error:', e);
      return false;
    }
  }
};
