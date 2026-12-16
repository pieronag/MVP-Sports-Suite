import { cached } from '@/services/client/player/cache';
import { collection, query, where, getDocs, documentId, doc, getDoc, orderBy, type DocumentData } from 'firebase/firestore';
import { db } from '@/services/client/firebase';
import { postApi } from '@/services/client/apiClient';
import { normalizeVenue } from '@/utils/venueModel';

export interface Tenant {
    id: string;
    name: string;
    address?: string;
    description?: string;
    phone?: string;
    instagram?: string;
    whatsapp?: string;
    coordinates?: { lat: number; lng: number };
    imageUrl?: string;
    rating?: number;
    sports?: string[];
    pricing?: Record<string, Record<string, number>>;
    location?: unknown;
    priorityScore?: number;
    openingHours?: string;
    amenities?: string[];
    gallery?: string[];
    commune?: string;
    features?: { seo?: boolean; topPosition?: boolean; ads?: boolean; analytics?: boolean; marketing?: boolean; support?: boolean; api?: boolean; multiRecinto?: boolean };
    openTime?: string;
    closeTime?: string;
    schedule?: unknown;
    paymentApiActive?: boolean;
    transbankCommerceCode?: string;
}

export interface Court {
    id: string;
    tenantId: string;
    name: string;
    sport: string;
    price?: number;
}

const processTenantData = (id: string, raw: DocumentData): Tenant => {
    const stockImages: Record<string, string> = {
        padel: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8',
        futbol: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018',
        tenis: 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6',
        basketball: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018',
        general: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018',
    };
    const v = normalizeVenue(id, raw);
    const sport = (v.sports[0] || 'general').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return {
        id, ...raw, name: raw.name || 'Sin Nombre',
        imageUrl: v.imageUrl || stockImages[sport] || stockImages.general,
        rating: v.rating,
        sports: v.sports,
        coordinates: { ...raw.coordinates, lat: v.location?.lat ?? 0, lng: v.location?.lng ?? 0 },
        address: v.address || 'Ubicación no disponible',
        features: raw.features || { seo: true, topPosition: false, ads: false, analytics: true },
        gallery: v.gallery,
        openTime: raw.openTime,
        closeTime: raw.closeTime,
        schedule: raw.schedule,
    } as Tenant;
};

export const venueService = {
    async getVenues(): Promise<Tenant[]> {
        return cached('venues', 5 * 60_000, () => venueService._loadVenues());
    },

    async _loadVenues(): Promise<Tenant[]> {
        const tenantsRef = collection(db, 'tenants');
        const querySnapshot = await getDocs(tenantsRef);
        return querySnapshot.docs
            .filter(doc => normalizeVenue(doc.id, doc.data()).state === 'active')
            .map(doc => processTenantData(doc.id, doc.data()))
            .sort((a, b) => ((b.features?.topPosition ? 1 : 0) - (a.features?.topPosition ? 1 : 0)) || (b.priorityScore ?? 10) - (a.priorityScore ?? 10));
    },

    async getVenueById(tenantId: string): Promise<Tenant | null> {
        const ref = doc(db, 'tenants', tenantId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return null;
        return processTenantData(snap.id, snap.data());
    },

    async getVenuesByIds(tenantIds: string[]): Promise<Tenant[]> {
        if (!tenantIds?.length) return [];
        const tenantsRef = collection(db, 'tenants');
        const chunkArray = (arr: string[], size: number) => Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, i * size + size));
        const tenants: Tenant[] = [];
        await Promise.all(chunkArray(tenantIds, 10).map(async (chunk) => {
            const q = query(tenantsRef, where(documentId(), 'in', chunk));
            const snap = await getDocs(q);
            snap.docs.forEach(d => tenants.push(processTenantData(d.id, d.data())));
        }));
        return tenants;
    },

    async getCourtsByTenant(tenantId: string): Promise<Court[]> {
        const courtsRef = collection(db, 'courts');
        const q = query(courtsRef, where('tenantId', '==', tenantId));
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as Court));
    },

    // La reseña la valida y guarda el servidor (solo quien jugó, una por reserva) y recalcula el promedio del recinto
    async submitVenueFeedback(_tenantId: string, bookingId: string, rating: number, comment: string) {
        await postApi('/api/reviews', { bookingId, rating, comment });
    },

    async getVenueFeedback(tenantId: string) {
        const q = query(collection(db, 'reviews'), where('venueId', '==', tenantId), orderBy('date', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
};
