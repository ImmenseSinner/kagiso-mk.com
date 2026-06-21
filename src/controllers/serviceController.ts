import { Request, Response } from 'express';
import { Service } from '../models';

/** Get all services, grouped by category */
export const listServices = async (req: Request, res: Response) => {
  try {
    const services = await Service.findAll({
      where: { active: true },
      order: [['category', 'ASC'], ['displayOrder', 'ASC']]
    });

    // Group by category
    const grouped: Record<string, typeof services> = {};
    services.forEach((s) => {
      const cat = s.category || 'Other';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(s);
    });

    res.json({ services, grouped });
  } catch (error) {
    console.error('List services error:', error);
    res.status(500).json({ error: 'Could not fetch services.' });
  }
};

/** Get a single service by ID or slug */
export const getService = async (req: Request, res: Response) => {
  try {
    const { idOrSlug } = req.params;
    const isNumeric = /^\d+$/.test(idOrSlug);
    
    const service = await Service.findOne({
      where: isNumeric ? { id: parseInt(idOrSlug) } : { slug: idOrSlug }
    });

    if (!service) {
      return res.status(404).json({ error: 'Service not found.' });
    }

    res.json({ service });
  } catch (error) {
    console.error('Get service error:', error);
    res.status(500).json({ error: 'Could not fetch service.' });
  }
};

/** Get all categories */
export const listCategories = async (req: Request, res: Response) => {
  try {
    const services = await Service.findAll({
      attributes: ['category'],
      where: { active: true },
      group: ['category']
    });
    const categories = services.map((s) => s.category).filter(Boolean);
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ error: 'Could not fetch categories.' });
  }
};