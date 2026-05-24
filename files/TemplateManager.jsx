/**
 * Composant TemplateManager pour CCME Manager
 * Interface React pour générer des documents avec variables
 * Stack: Next.js 15, Shadcn/ui, Supabase, TailwindCSS
 */

'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, Download, Copy, AlertCircle, CheckCircle } from 'lucide-react';

// ============================================
// TEMPLATES DISPONIBLES
// ============================================

const TEMPLATES_CONFIG = {
  'PROCURATION_SPECIALE': {
    name: 'Procuration Spéciale',
    category: 'Procurations & Mandats',
    description: 'Mandat spécial donné à une fiduciaire',
    isDGIOfficial: false
  },
  'CONTRAT_DOMICILIATION': {
    name: 'Contrat de Domiciliation',
    category: 'Contrats commerciaux',
    description: 'Mise à disposition d\'une adresse pour siège social',
    isDGIOfficial: false
  },
  'CONTRAT_BAIL_COMMERCIAL': {
    name: 'Contrat de Bail Commercial',
    category: 'Contrats commerciaux',
    description: 'Location d\'un local à usage commercial',
    isDGIOfficial: false
  },
  'DEMANDE_INSCRIPTION_TP': {
    name: 'Demande d\'Attestation TP (AAC050B)',
    category: 'Formulaires DGI',
    description: 'Formulaire officiel DGI - Mise en page conservée',
    isDGIOfficial: true
  },
  'DECLARATION_EXISTENCE': {
    name: 'Déclaration d\'Existence (ADM050)',
    category: 'Formulaires DGI',
    description: 'Formulaire officiel DGI - Mise en page conservée',
    isDGIOfficial: true
  }
};

// ============================================
// FORMULAIRES PAR TEMPLATE
// ============================================

const TEMPLATE_FORMS = {
  'PROCURATION_SPECIALE': {
    sections: [
      {
        title: 'Mandant (Personne donnant le mandat)',
        fields: [
          { name: 'mandant.nom', label: 'Nom', type: 'text', required: true },
          { name: 'mandant.prenom', label: 'Prénom', type: 'text', required: true },
          { name: 'mandant.nationalite', label: 'Nationalité', type: 'text', required: true },
          { name: 'mandant.date_naissance', label: 'Date de naissance', type: 'date', required: true },
          { name: 'mandant.cin', label: 'N° CIN', type: 'text', required: true },
          { name: 'mandant.adresse', label: 'Adresse', type: 'textarea', required: true }
        ]
      },
      {
        title: 'Fiduciaire (Entreprise chargée du mandat)',
        fields: [
          { name: 'fiduciaire.denomination', label: 'Dénomination', type: 'text', required: true },
          { name: 'fiduciaire.statut_juridique', label: 'Statut juridique', type: 'text', required: true }
        ]
      },
      {
        title: 'Société concernée',
        fields: [
          { name: 'societe.nom', label: 'Dénomination', type: 'text', required: true },
          { name: 'societe.statut_juridique', label: 'Statut juridique', type: 'text', required: true }
        ]
      }
    ]
  },
  'CONTRAT_BAIL_COMMERCIAL': {
    sections: [
      {
        title: 'Bailleur (Propriétaire)',
        fields: [
          { name: 'bailleur.nom', label: 'Nom', type: 'text', required: true },
          { name: 'bailleur.prenom', label: 'Prénom', type: 'text', required: true },
          { name: 'bailleur.cin', label: 'N° CIN', type: 'text', required: true },
          { name: 'bailleur.date_naissance', label: 'Date de naissance', type: 'date', required: true },
          { name: 'bailleur.adresse', label: 'Adresse', type: 'textarea', required: true }
        ]
      },
      {
        title: 'Preneur (Locataire)',
        fields: [
          { name: 'preneur.denomination', label: 'Dénomination', type: 'text', required: true },
          { name: 'preneur.statut_juridique', label: 'Statut juridique', type: 'select', options: ['SARL', 'EIRL', 'SA', 'SNC'], required: true },
          { name: 'preneur.capital', label: 'Capital social', type: 'text', required: true },
          { name: 'preneur.adresse', label: 'Adresse du siège', type: 'textarea', required: true },
          { name: 'preneur.representant_nom', label: 'Représentant - Nom', type: 'text', required: true },
          { name: 'preneur.representant_cin', label: 'Représentant - N° CIN', type: 'text', required: true }
        ]
      },
      {
        title: 'Immeuble loué',
        fields: [
          { name: 'immeuble.titre_foncier', label: 'N° Titre foncier', type: 'text', required: true },
          { name: 'immeuble.adresse', label: 'Adresse complète', type: 'textarea', required: true },
          { name: 'immeuble.designation_locale', label: 'Désignation', type: 'text', required: true }
        ]
      },
      {
        title: 'Activité commerciale',
        fields: [
          { name: 'activite.type', label: 'Type (commercial/industriel)', type: 'text', required: true },
          { name: 'activite.designation', label: 'Désignation', type: 'textarea', required: true }
        ]
      },
      {
        title: 'Conditions financières',
        fields: [
          { name: 'loyer.montant_mensuel', label: 'Loyer mensuel (DH)', type: 'number', required: true },
          { name: 'loyer.tsc_pourcentage', label: 'Pourcentage TSC (%)', type: 'number', required: true },
          { name: 'loyer.tsc_montant', label: 'Montant TSC (DH)', type: 'number', required: true },
          { name: 'loyer.modalites_paiement', label: 'Modalités de paiement', type: 'text', required: true },
          { name: 'depot_garantie.montant', label: 'Dépôt de garantie (DH)', type: 'number', required: true }
        ]
      },
      {
        title: 'Durée et révision',
        fields: [
          { name: 'duree.nombre_ans', label: 'Durée (années)', type: 'number', required: true },
          { name: 'duree.date_debut', label: 'Date de début', type: 'date', required: true },
          { name: 'revision.pourcentage', label: 'Révision (%)', type: 'number', required: true },
          { name: 'revision.periode_ans', label: 'Période révision (années)', type: 'number', required: true }
        ]
      }
    ]
  }
};

// ============================================
// COMPOSANT TEMPLATE MANAGER
// ============================================

export default function TemplateManager() {
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [category, setCategory] = useState('all');
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState(null);
  const [documentName, setDocumentName] = useState('');

  // Charger les templates
  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('document_templates')
        .select('*');

      if (error) throw error;
      setTemplates(data || []);
    } catch (error) {
      setMessage({
        type: 'error',
        text: 'Erreur lors du chargement des templates'
      });
    } finally {
      setLoading(false);
    }
  };

  // Sélectionner un template
  const handleSelectTemplate = (templateKey) => {
    setSelectedTemplate(templateKey);
    setFormData({});
    setDocumentName('');
    setMessage(null);
  };

  // Gérer les changements dans le formulaire
  const handleFormChange = (fieldName, value) => {
    setFormData(prev => {
      const updated = { ...prev };
      const keys = fieldName.split('.');
      let current = updated;
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) {
          current[keys[i]] = {};
        }
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return updated;
    });
  };

  // Générer le document
  const handleGenerateDocument = async () => {
    if (!documentName.trim()) {
      setMessage({ type: 'error', text: 'Veuillez entrer un nom pour le document' });
      return;
    }

    try {
      setGenerating(true);

      // Appel API pour générer le document
      const response = await fetch('/api/documents/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateKey: selectedTemplate,
          variables: formData,
          documentName: documentName
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erreur lors de la génération');
      }

      const data = await response.json();

      // Télécharger le fichier
      const blob = Buffer.from(data.buffer, 'base64');
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${documentName}.docx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);

      setMessage({
        type: 'success',
        text: 'Document généré et téléchargé avec succès !'
      });

      // Réinitialiser
      setTimeout(() => {
        setSelectedTemplate(null);
        setFormData({});
        setDocumentName('');
      }, 2000);

    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'Erreur lors de la génération du document'
      });
    } finally {
      setGenerating(false);
    }
  };

  // Obtenir les catégories
  const categories = [...new Set(Object.values(TEMPLATES_CONFIG).map(t => t.category))];

  // Filtrer les templates
  const filteredTemplates = Object.entries(TEMPLATES_CONFIG).filter(
    ([_, config]) => category === 'all' || config.category === category
  );

  return (
    <div className="w-full max-w-6xl mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Gestionnaire de Documents</h1>
        <p className="text-muted-foreground">
          Générez des documents professionnels avec vos variables personnalisées
        </p>
      </div>

      {message && (
        <Alert variant={message.type === 'error' ? 'destructive' : 'default'}>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="templates" className="w-full">
        <TabsList>
          <TabsTrigger value="templates">Sélection des templates</TabsTrigger>
          {selectedTemplate && <TabsTrigger value="form">Formulaire</TabsTrigger>}
        </TabsList>

        {/* TAB 1: Sélection des templates */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex gap-2">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Filtrer par catégorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les documents</SelectItem>
                {categories.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loading ? (
              <div className="col-span-full flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : (
              filteredTemplates.map(([key, config]) => (
                <Card
                  key={key}
                  className={`cursor-pointer transition-all ${
                    selectedTemplate === key ? 'ring-2 ring-blue-500' : 'hover:shadow-lg'
                  }`}
                  onClick={() => handleSelectTemplate(key)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{config.name}</CardTitle>
                        <CardDescription className="text-sm">
                          {config.category}
                        </CardDescription>
                      </div>
                      {config.isDGIOfficial && (
                        <Badge variant="outline" className="ml-2">
                          DGI Officiel
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {config.description}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB 2: Formulaire */}
        {selectedTemplate && (
          <TabsContent value="form" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>
                  {TEMPLATES_CONFIG[selectedTemplate].name}
                </CardTitle>
                <CardDescription>
                  Remplissez les informations ci-dessous pour générer votre document
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Nom du document */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nom du document</label>
                  <Input
                    placeholder="Ex: Procuration_Mansouri_2026"
                    value={documentName}
                    onChange={(e) => setDocumentName(e.target.value)}
                  />
                </div>

                {/* Sections du formulaire */}
                {TEMPLATE_FORMS[selectedTemplate]?.sections.map((section, idx) => (
                  <div key={idx} className="space-y-4 border-t pt-4">
                    <h3 className="font-semibold text-lg">{section.title}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {section.fields.map(field => (
                        <div key={field.name} className="space-y-2">
                          <label className="text-sm font-medium">
                            {field.label}
                            {field.required && <span className="text-red-500"> *</span>}
                          </label>

                          {field.type === 'textarea' ? (
                            <textarea
                              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                              rows="3"
                              value={formData[field.name.split('.')[0]]?.[field.name.split('.')[1]] || ''}
                              onChange={(e) => handleFormChange(field.name, e.target.value)}
                            />
                          ) : field.type === 'select' ? (
                            <select
                              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                              value={formData[field.name.split('.')[0]]?.[field.name.split('.')[1]] || ''}
                              onChange={(e) => handleFormChange(field.name, e.target.value)}
                            >
                              <option value="">Sélectionner</option>
                              {field.options?.map(opt => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                          ) : (
                            <Input
                              type={field.type}
                              value={formData[field.name.split('.')[0]]?.[field.name.split('.')[1]] || ''}
                              onChange={(e) => handleFormChange(field.name, e.target.value)}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Boutons d'action */}
                <div className="flex gap-3 justify-end pt-6 border-t">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedTemplate(null)}
                  >
                    Retour
                  </Button>
                  <Button
                    onClick={handleGenerateDocument}
                    disabled={generating || !documentName.trim()}
                  >
                    {generating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Générer et télécharger
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
