import type { Creator, Stats, PromptPack, Occasion, Template, Printer, PrintJob, PrinterStats, PrinterSettings } from '../types';

const MOCK_DELAY = 500;

// --- MOCK DATABASE ---
let mockCreators: Creator[] = [
    { id: 'creator-1', name: 'AI Artisan', email: 'creator@test.com', approval_status: 'approved', is_approved: true, created_at: new Date().toISOString() }
];
let mockPrinters: Printer[] = [
    { id: 'printer-1', user_id: 'user-printer-1', business_name: 'Speedy Prints', email: 'printer@test.com', phone: '123-456-7890', approval_status: 'approved', is_active: true, is_approved: true, created_at: new Date().toISOString() }
];

let mockOccasions: Occasion[] = [
    { id: 'occ-1', name: 'Birthday' },
    { id: 'occ-2', name: 'Wedding' },
    { id: 'occ-3', name: 'Graduation' },
];

let mockPacks: PromptPack[] = [
    { id: 'pack-1', name: 'Classic Birthday Portraits', occasion_id: 'occ-1', occasion_name: 'Birthday', gender: 'Female', template_count: 2, created_at: new Date().toISOString(), status: 'Active', description: 'Timeless birthday shots.' },
    { id: 'pack-2', name: 'Modern Wedding Styles', occasion_id: 'occ-2', occasion_name: 'Wedding', gender: 'Male', template_count: 1, created_at: new Date().toISOString(), status: 'Active', description: 'Elegant and modern wedding photography prompts.' },
];

let mockTemplates: Template[] = [
    { id: 'tpl-1', prompt_pack_id: 'pack-1', name: 'Cake Celebration', category: 'Pack', gender: 'Female', sample_image_url: 'https://picsum.photos/seed/tpl1/400/400', created_at: new Date().toISOString(), base_prompt: 'A woman happily blowing out candles on a birthday cake.' },
    { id: 'tpl-2', prompt_pack_id: 'pack-1', name: 'Gift Opening Joy', category: 'Trending', gender: 'Female', sample_image_url: 'https://picsum.photos/seed/tpl2/400/400', created_at: new Date().toISOString(), base_prompt: 'A woman joyfully opening a beautifully wrapped gift.' },
    { id: 'tpl-3', prompt_pack_id: 'pack-2', name: 'Groom Awaits', category: 'Pack', gender: 'Male', sample_image_url: 'https://picsum.photos/seed/tpl3/400/400', created_at: new Date().toISOString(), base_prompt: 'A handsome groom waiting at the altar, looking emotional.' },
];

let mockPrintJobs: PrintJob[] = [
    { id: 'job-1', job_id: 'WA-123', artwork_name: 'Sunset over Lagos', frame_size: '12x12', price_naira: 3500, preview_image_url: 'https://picsum.photos/seed/job1/400/400', delivery_city: 'Lagos', delivery_state: 'Lagos State', created_at: '2024-07-28T10:00:00Z', can_accept: true },
    { id: 'job-2', job_id: 'WA-124', artwork_name: 'Abuja Cityscape', frame_size: '16x16', price_naira: 5000, preview_image_url: 'https://picsum.photos/seed/job2/400/400', delivery_city: 'Abuja', delivery_state: 'FCT', created_at: '2024-07-28T11:30:00Z', can_accept: true },
    { id: 'job-3', job_id: 'WA-125', artwork_name: 'Modern Portrait', frame_size: '12x12', price_naira: 3200, preview_image_url: 'https://picsum.photos/seed/job3/400/400', delivery_city: 'Lagos', delivery_state: 'Lagos State', created_at: '2024-07-27T15:00:00Z', can_accept: false },
];

let mockPrinterSettings: PrinterSettings = {
    business_name: 'Speedy Prints',
    email: 'printer@test.com',
    phone: '123-456-7890',
    cities_served: ['Lagos', 'Abuja'],
    print_sizes: ['12x12', '16x16', '24x24'],
    base_price_per_sqft: 1500,
    offers: '10% off for first time customers!',
};

const apiCall = <T,>(data: T): Promise<T> => {
    return new Promise(resolve => setTimeout(() => resolve(data), MOCK_DELAY));
};
const apiError = (message: string): Promise<any> => {
     return new Promise((_, reject) => setTimeout(() => reject(new Error(message)), MOCK_DELAY));
}

type UserType = 'creator' | 'printer';

export const mockApi = {
    // --- AUTH ---
    checkAuth: (): Promise<{ isAuthenticated: boolean; userType: UserType | null }> => {
        const token = localStorage.getItem('authToken');
        const userType = localStorage.getItem('userType') as UserType | null;
        return Promise.resolve({ isAuthenticated: !!token, userType });
    },
    creatorLogin: (email: string, pass: string): Promise<void> => {
        const creator = mockCreators.find(c => c.email === email);
        if (creator && pass === 'password123') {
            localStorage.setItem('authToken', creator.id);
            localStorage.setItem('userType', 'creator');
            return apiCall(undefined);
        }
        return apiError('Invalid email or password.');
    },
    printerLogin: (email: string, pass: string): Promise<void> => {
        const printer = mockPrinters.find(c => c.email === email);
        if (printer && pass === 'password123') {
            localStorage.setItem('authToken', printer.id);
            localStorage.setItem('userType', 'printer');
            return apiCall(undefined);
        }
        return apiError('Invalid email or password.');
    },
    logout: (): Promise<void> => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('userType');
        return apiCall(undefined);
    },
    creatorSignup: (data: { email: string, name: string, bio?: string, website_url?: string }): Promise<void> => {
        if (mockCreators.some(c => c.email === data.email)) {
            return apiError('An account with this email already exists.');
        }
        const newCreator: Creator = {
            id: `creator-${Date.now()}`,
            ...data,
            approval_status: 'pending',
            is_approved: false,
            created_at: new Date().toISOString(),
        };
        mockCreators.push(newCreator);
        return apiCall(undefined);
    },
    printerSignup: (data: { email: string; business_name: string; phone?: string; cities_served: string }): Promise<void> => {
        if (mockPrinters.some(p => p.email === data.email)) {
             return apiError('An account with this email already exists.');
        }
        const newPrinter: Printer = {
            id: `printer-${Date.now()}`,
            user_id: `user-printer-${Date.now()}`,
            email: data.email,
            business_name: data.business_name,
            phone: data.phone,
            approval_status: 'pending',
            is_active: false,
            is_approved: false,
            created_at: new Date().toISOString(),
        };
        mockPrinters.push(newPrinter);
        return apiCall(undefined);
    },

    // --- CREATOR ---
    getCreatorProfile: (): Promise<Creator> => {
        const id = localStorage.getItem('authToken');
        const creator = mockCreators.find(c => c.id === id);
        if (creator) return apiCall(creator);
        return apiError('Creator not found.');
    },
    getCreatorStats: (): Promise<Stats> => {
        return apiCall({
            total_packs: mockPacks.length,
            total_templates: mockTemplates.length,
            total_usage: 1337,
            account_status: 'approved',
        });
    },

    // --- OCCASIONS ---
    getOccasions: (): Promise<Occasion[]> => apiCall(mockOccasions),
    createOccasion: (name: string): Promise<Occasion> => {
        const newOccasion: Occasion = { id: `occ-${Date.now()}`, name };
        mockOccasions.push(newOccasion);
        return apiCall(newOccasion);
    },

    // --- PACKS ---
    getCreatorPacks: (): Promise<PromptPack[]> => apiCall(mockPacks),
    getPackDetails: (packId: string): Promise<PromptPack> => {
        const pack = mockPacks.find(p => p.id === packId);
        if(pack) return apiCall(pack);
        return apiError("Pack not found");
    },
    createPack: (data: { occasion_id: string; gender: 'Male' | 'Female'; name: string; description?: string }): Promise<PromptPack> => {
        const occasion = mockOccasions.find(o => o.id === data.occasion_id);
        const newPack: PromptPack = {
            id: `pack-${Date.now()}`,
            ...data,
            occasion_name: occasion?.name || 'Unknown',
            template_count: 0,
            status: 'Active',
            created_at: new Date().toISOString(),
        };
        mockPacks.push(newPack);
        return apiCall(newPack);
    },

    // --- TEMPLATES ---
    getPackTemplates: (packId: string): Promise<Template[]> => {
        return apiCall(mockTemplates.filter(t => t.prompt_pack_id === packId));
    },
    createTemplate: (data: {
        prompt_pack_id: string;
        name: string;
        description?: string;
        base_prompt: string;
        props: string;
        category: 'Pack' | 'Trending';
        gender: 'Male' | 'Female';
        image: File;
    }): Promise<Template> => {
        const newTemplate: Template = {
            id: `tpl-${Date.now()}`,
            prompt_pack_id: data.prompt_pack_id,
            name: data.name,
            description: data.description,
            base_prompt: data.base_prompt,
            props: data.props ? JSON.parse(data.props) : [],
            category: data.category,
            gender: data.gender,
            sample_image_url: `https://picsum.photos/seed/${Date.now()}/400/400`,
            created_at: new Date().toISOString()
        };
        mockTemplates.push(newTemplate);
        const pack = mockPacks.find(p => p.id === data.prompt_pack_id);
        if (pack) pack.template_count++;

        return apiCall(newTemplate);
    },
    deleteTemplate: (templateId: string): Promise<void> => {
        const index = mockTemplates.findIndex(t => t.id === templateId);
        if (index > -1) {
            const packId = mockTemplates[index].prompt_pack_id;
            mockTemplates.splice(index, 1);
            const pack = mockPacks.find(p => p.id === packId);
            if (pack) pack.template_count--;
            return apiCall(undefined);
        }
        return apiError("Template not found");
    },

    // --- PRINTER ---
    getPrinterProfile: (): Promise<Printer> => {
        const id = localStorage.getItem('authToken');
        const printer = mockPrinters.find(p => p.id === id);
        if (printer) return apiCall(printer);
        return apiError('Printer not found.');
    },
    getPrinterStats: (): Promise<PrinterStats> => {
        return apiCall({
            total_received: 150,
            pending: 12,
            delivered: 138,
            total_revenue_naira: 483000,
        });
    },
    getPrinterJobs: (): Promise<PrintJob[]> => {
        return apiCall(mockPrintJobs);
    },
    acceptJob: (jobId: string): Promise<{ success: boolean }> => {
        const job = mockPrintJobs.find(j => j.id === jobId);
        if (job && job.can_accept) {
            job.can_accept = false; // Simulate another printer taking it
            // In a real app, this would be removed from the list for this user
            mockPrintJobs = mockPrintJobs.filter(j => j.id !== jobId);
            return apiCall({ success: true });
        }
        return apiError("Job could not be accepted. It may have already been taken.");
    },
    getPrinterSettings: (): Promise<PrinterSettings> => {
        return apiCall(mockPrinterSettings);
    },
    updatePrinterSettings: (settings: Partial<PrinterSettings>): Promise<{ success: boolean }> => {
        mockPrinterSettings = { ...mockPrinterSettings, ...settings };
        return apiCall({ success: true });
    },
};
