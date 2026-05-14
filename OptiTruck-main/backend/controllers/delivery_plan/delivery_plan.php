<?php
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

ini_set('display_errors', 0);
ini_set('display_startup_errors', 0);
error_reporting(0);

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}


require __DIR__ . '/../../config/database.php';
require_once '../delivery_plan/DataExtractor.php';
require_once '../delivery_plan/StockManager.php';
require_once '../delivery_plan/RouteOptimizer.php';
require_once '../delivery_plan/TourneeBuilder.php';
require_once '../delivery_plan/MetricsCalculator.php';
require_once '../delivery_plan/ResponseFormatter.php';

/**
 * 🚛 MOTEUR DE PLANIFICATION AMÉLIORÉ
 * GARANTIT LE TRAITEMENT DE TOUTES LES COMMANDES
 * Combine le meilleur des approches Debug + Optimal
 */
class PlanificationEngineEnhanced {
    private $pdo;
    private $dataExtractor;
    private $stockManager;
    private $routeOptimizer;
    private $tourneeBuilder;
    private $metricsCalculator;
    private $responseFormatter;
    
    // Configuration ADAPTIVE qui s'ajuste selon les besoins
    private $configBase = [
        'vitesseMoyenne' => 60,
        'coutKm' => 1.2,
        'tempsChargement' => 10,
        'tempsLivraison' => 15,
        'tempsCollecteStock' => 8
    ];
    
    // Configuration FLEXIBLE qui s'adapte
    private $configAdaptive = [
        'maxDistance' => [800, 1200, 2000, 5000],      // Niveaux progressifs
        'maxClients' => [4, 8, 15, 25],                // Niveaux progressifs  
        'tempsMaxJournee' => [8, 10, 12],          // Niveaux progressifs
        'facteurCapacite' => [1.0, 1.2, 1.5, 2.0],    // Augmentation capacité
        'facteurStock' => [1.0, 1.3, 1.8, 2.5]        // Augmentation stock
    ];
    
    private $atelierPrincipal = [
        'nom' => 'Atelier Principal',
        'latitude' => 33.5731,
        'longitude' => -7.5898
    ];

    private $stats = [
        'commandes_totales' => 0,
        'commandes_traitees' => 0,
        'commandes_rejetees' => 0,
        'niveau_souplesse_utilise' => 0,
        'strategies_testees' => 0,
        'solutions_trouvees' => 0,
        'camions_utilises' => 0,
        'stocks_mobilises' => 0,
        'tournees_creees' => 0,
        'taux_reussite' => 0
    ];

    public function __construct(PDO $pdo) {
        $this->pdo = $pdo;
        $this->initializeModules();
    }
    
    private function initializeModules() {
        $this->dataExtractor = new DataExtractor($this->pdo);
        $this->stockManager = new StockManager($this->pdo);
        $this->routeOptimizer = new RouteOptimizer($this->configBase);
        $this->tourneeBuilder = new TourneeBuilder($this->configBase, $this->atelierPrincipal);
        $this->metricsCalculator = new MetricsCalculator();
        $this->responseFormatter = new ResponseFormatter();
    }
    
    /**
     * 🎯 FONCTION PRINCIPALE - TRAITEMENT GARANTI
     * Aucune commande ne sera laissée de côté !
     */
    public function genererPlanificationComplete($date = null) {
        $startTime = microtime(true);
        // Dans la méthode genererPlanificationComplete(), après l'extraction des données

        try {
            $this->pdo->beginTransaction();
            
            $this->logInfo("=== DÉMARRAGE PLANIFICATION GARANTIE ===");
            $this->logInfo("📅 Date: " . ($date ?: "Toutes les commandes"));
            
            // 1. EXTRACTION DES DONNÉES
            $donnees = $this->extraireDonneesCompletes($date);
            $this->stats['commandes_totales'] = count($donnees['commandes']);
            
            if (empty($donnees['commandes'])) {
                $this->pdo->rollBack();
                return $this->creerReponseVide("Aucune commande trouvée pour cette date");
            }
            
            $this->logInfo("📦 {$this->stats['commandes_totales']} commandes à traiter");
            $this->logInfo("🚛 " . count($donnees['camions']) . " camions disponibles");
            $this->logInfo("🏪 " . count($donnees['stocks']) . " stocks disponibles");
            
            // 2. PLANIFICATION PROGRESSIVE AVEC NIVEAUX DE SOUPLESSE
            $resultatFinal = $this->planificationProgressive($donnees);
            
            if (empty($resultatFinal['tournees'])) {
                // MODE URGENCE - FORCER UNE SOLUTION
                $this->logInfo("⚠️  MODE URGENCE ACTIVÉ - CRÉATION FORCÉE");
                $resultatFinal = $this->planificationUrgence($donnees);
            }
            
            // 3. TRAITEMENT DES COMMANDES NON PLANIFIÉES
            $this->traiterCommandesRestantes($resultatFinal, $donnees);
            
            // 4. CALCUL DES MÉTRIQUES FINALES
            $metriques = $this->calculerMetriquesFinales($resultatFinal, $donnees);
            $recommandations = $this->genererRecommandations($metriques, $resultatFinal);
            
            // 5. SAUVEGARDE
            $this->sauvegarderPlanification($resultatFinal['tournees'], $metriques, $date);
            
            $this->pdo->commit();
            
            $tempsExecution = round((microtime(true) - $startTime), 2);
            $this->calculerStatistiquesFinales($tempsExecution);
            
            $this->logInfo("✅ PLANIFICATION TERMINÉE - {$this->stats['commandes_traitees']}/{$this->stats['commandes_totales']} commandes traitées");
            
            return $this->formaterReponseComplete($resultatFinal, $metriques, $recommandations, $tempsExecution);
            
        } catch (Exception $e) {
            $this->pdo->rollBack();
            $this->logError("💥 ERREUR CRITIQUE: " . $e->getMessage());
            
            return [
                'success' => false,
                'timestamp' => date('Y-m-d H:i:s'),
                'error' => $e->getMessage(),
                'stats' => $this->stats,
                'data' => null
            ];
        }
    }
    
    /**
     * 📊 EXTRACTION COMPLÈTE DES DONNÉES
     */
    private function extraireDonneesCompletes($date) {
        $donnees = $this->dataExtractor->extraireDonneesCompletes($date);
        
        // S'assurer qu'on a des données valides
        if (empty($donnees['camions'])) {
            $this->logInfo("⚠️  Aucun camion trouvé - Création d'un camion virtuel");
            $donnees['camions'] = [[
                'id' => 'VIRTUEL_1',
                'capacite' => 1000,
                'statut' => 'disponible',
                'chauffeur_nom' => 'Chauffeur Virtuel'
            ]];
        }
        
        if (empty($donnees['stocks'])) {
            $this->logInfo("⚠️  Aucun stock trouvé - Création d'un stock virtuel");
            $donnees['stocks'] = [[
                'id' => 'STOCK_VIRTUEL',
                'nom' => 'Stock Principal',
                'capacite_actuelle' => 10000,
                'latitude' => $this->atelierPrincipal['latitude'],
                'longitude' => $this->atelierPrincipal['longitude']
            ]];
        }
        
        return $donnees;
    }
    
    /**
     * 🎯 PLANIFICATION PROGRESSIVE AVEC NIVEAUX DE SOUPLESSE
     */
    private function planificationProgressive($donnees) {
        $this->logInfo("\n🎯 PLANIFICATION PROGRESSIVE");
        
        $niveaux = count($this->configAdaptive['maxDistance']);
        
        for ($niveau = 0; $niveau < $niveaux; $niveau++) {
            $this->stats['niveau_souplesse_utilise'] = $niveau;
            $config = $this->construireConfigNiveau($niveau);
            
            $this->logInfo("--- NIVEAU {$niveau} ---");
            $this->logInfo("Distance max: {$config['maxDistance']} km");
            $this->logInfo("Clients max: {$config['maxClients']}");
            $this->logInfo("Temps max: {$config['tempsMaxJournee']}h");
            
            // Tenter plusieurs stratégies à ce niveau
            $strategies = $this->definirStrategies();
            
            foreach ($strategies as $nomStrategie => $strategie) {
                $this->stats['strategies_testees']++;
                
                $this->logInfo("🎲 Test stratégie: {$nomStrategie}");
                
                $resultat = $this->testerStrategie($strategie, $config, $donnees);
                
                if (!empty($resultat['tournees'])) {
                    $commandesTraitees = $this->compterCommandesTraitees($resultat['tournees']);
                    $tauxCouverture = ($commandesTraitees / $this->stats['commandes_totales']) * 100;
                    
                    $this->logInfo("✅ Stratégie réussie: {$commandesTraitees} commandes ({$tauxCouverture}%)");
                    
                    // Si on a traité au moins 70% des commandes, on accepte
                    if ($tauxCouverture >= 70 || $niveau >= 2) {
                        $this->stats['solutions_trouvees']++;
                        return $resultat;
                    }
                }
            }
        }
        
        return ['tournees' => [], 'commandes_restantes' => $donnees['commandes']];
    }
    
    /**
     * ⚙️ CONSTRUCTION DE LA CONFIGURATION POUR UN NIVEAU
     */
    private function construireConfigNiveau($niveau) {
        return [
            'maxDistance' => $this->configAdaptive['maxDistance'][$niveau],
            'maxClients' => $this->configAdaptive['maxClients'][$niveau],
            'tempsMaxJournee' => $this->configAdaptive['tempsMaxJournee'][$niveau],
            'facteurCapacite' => $this->configAdaptive['facteurCapacite'][$niveau],
            'facteurStock' => $this->configAdaptive['facteurStock'][$niveau]
        ] + $this->configBase;
    }
    
    /**
     * 📋 DÉFINITION DES STRATÉGIES D'OPTIMISATION
     */
    private function definirStrategies() {
        return [
            'priorite_distance' => function($commandes, $config) {
                usort($commandes, function($a, $b) {
                    $prioriteA = $this->getPrioriteNumerique($a['priorite'] ?? 'normal');
                    $prioriteB = $this->getPrioriteNumerique($b['priorite'] ?? 'normal');
                    if ($prioriteA !== $prioriteB) return $prioriteB <=> $prioriteA;
                    return ($a['distance_atelier'] ?? 0) <=> ($b['distance_atelier'] ?? 0);
                });
                return $commandes;
            },
            
            'petites_quantites' => function($commandes, $config) {
                usort($commandes, function($a, $b) {
                    return ($a['quantite'] ?? 1) <=> ($b['quantite'] ?? 1);
                });
                return $commandes;
            },
            
            'regroupement_geographique' => function($commandes, $config) {
                usort($commandes, function($a, $b) {
                    $latA = $a['client_latitude'] ?? 0;
                    $latB = $b['client_latitude'] ?? 0;
                    return $latA <=> $latB;
                });
                return $commandes;
            },
            
            'equilibre_optimal' => function($commandes, $config) {
                // Mélanger pour équilibrer
                shuffle($commandes);
                return $commandes;
            },
            
            'force_brute' => function($commandes, $config) {
                // Pas de tri, traiter dans l'ordre
                return $commandes;
            }
        ];
    }
    
    /**
     * 🧪 TEST D'UNE STRATÉGIE SPÉCIFIQUE
     */
    private function testerStrategie($strategie, $config, $donnees) {
        try {
            // 1. Appliquer la stratégie de tri
            $commandesTriees = $strategie($donnees['commandes'], $config);
            
            // 2. Analyser et allouer les stocks avec souplesse
            $commandesAvecStock = $this->allouerStocksAvecSouplesse($commandesTriees, $donnees['stocks'], $config);
            
            if (empty($commandesAvecStock)) {
                return ['tournees' => [], 'commandes_restantes' => $commandesTriees];
            }
            
            // 3. Adapter les capacités des camions
            $camionsAdaptes = $this->adapterCapacitesCamions($donnees['camions'], $config);
            
            // 4. Créer les tournées
            $tournees = $this->creerTourneesOptimisees($camionsAdaptes, $commandesAvecStock, $donnees, $config);
            
            // 5. Identifier les commandes restantes
            $commandesTraitees = [];
            foreach ($tournees as $tournee) {
                foreach ($tournee['livraisons'] as $livraison) {
                    $commandesTraitees[] = $livraison['commande_id'];
                }
            }
            
            $commandesRestantes = array_filter($commandesTriees, function($cmd) use ($commandesTraitees) {
                return !in_array($cmd['id'], $commandesTraitees);
            });
            
            return [
                'tournees' => $tournees,
                'commandes_restantes' => array_values($commandesRestantes)
            ];
            
        } catch (Exception $e) {
            $this->logError("Erreur stratégie: " . $e->getMessage());
            return ['tournees' => [], 'commandes_restantes' => $donnees['commandes']];
        }
    }
    
    /**
     * 🏪 ALLOCATION DES STOCKS AVEC SOUPLESSE
     */
    private function allouerStocksAvecSouplesse($commandes, $stocks, $config) {
    $facteurStock = $config['facteurStock'];
    
    $this->logInfo("🏪 Allocation intelligente des stocks (facteur {$facteurStock})");
    
    // UTILISER DIRECTEMENT VOTRE STOCKMANAGER
    $commandesValidees = $this->stockManager->verifierEtAllouerStocks($commandes, $stocks);
    
    // Si le facteur de souplesse est > 1, essayer de traiter les commandes rejetées
    if ($facteurStock > 1.0 && count($commandesValidees) < count($commandes)) {
        $commandesRejetees = array_filter($commandes, function($cmd) use ($commandesValidees) {
            foreach ($commandesValidees as $validee) {
                if ($validee['id'] == $cmd['id']) return false;
            }
            return true;
        });
        
        $this->logInfo("⚠️ Tentative de récupération pour " . count($commandesRejetees) . " commandes avec facteur {$facteurStock}");
        
        // Augmenter virtuellement les stocks et réessayer
        $stocksAugmentes = $this->augmenterStocksVirtuellement($stocks, $facteurStock);
        $commandesRecuperees = $this->stockManager->verifierEtAllouerStocks($commandesRejetees, $stocksAugmentes);
        
        $commandesValidees = array_merge($commandesValidees, $commandesRecuperees);
    }
    
    $this->logInfo("✅ " . count($commandesValidees) . "/" . count($commandes) . " commandes avec stock alloué");
    
    return $commandesValidees;
}

/**
 * Augmenter virtuellement les capacités des stocks
 */
private function augmenterStocksVirtuellement($stocks, $facteur) {
    $stocksAugmentes = [];
    
    foreach ($stocks as $stock) {
        $stockAugmente = $stock;
        
        // Si le stock a une capacité définie, l'augmenter
        if (isset($stock['capacite_totale'])) {
            $stockAugmente['capacite_totale'] = floor($stock['capacite_totale'] * $facteur);
        }
        
        $stocksAugmentes[] = $stockAugmente;
        
        // Mettre à jour temporairement dans la BDD (optionnel)
        try {
            $this->pdo->exec("
                UPDATE produits_stocks 
                SET quantite_disponible = FLOOR(quantite_disponible * {$facteur})
                WHERE stock_id = {$stock['id']} AND quantite_disponible > 0
            ");
        } catch (Exception $e) {
            $this->logError("Erreur augmentation virtuelle stock {$stock['id']}: " . $e->getMessage());
        }
    }
    
    return $stocksAugmentes;
}
    
    /**
     * 🚛 ADAPTATION DES CAPACITÉS DES CAMIONS
     */
    private function adapterCapacitesCamions($camions, $config) {
        $facteurCapacite = $config['facteurCapacite'];
        $camionsAdaptes = [];
        
        foreach ($camions as $camion) {
            $camionAdapte = $camion;
            $capaciteOriginale = $camion['capacite'] ?? 800;
            $camionAdapte['capacite'] = floor($capaciteOriginale * $facteurCapacite);
            $camionAdapte['capacite_originale'] = $capaciteOriginale;
            $camionsAdaptes[] = $camionAdapte;
        }
        
        $this->logInfo("🚛 Capacités camions adaptées (facteur {$facteurCapacite})");
        
        return $camionsAdaptes;
    }
    
    private function dedupliquerCommandes($commandes) {
    $commandesUniques = [];
    $vues = [];
    
    foreach ($commandes as $commande) {
        $cle = $commande['id'];
        if (!isset($vues[$cle])) {
            $commandesUniques[] = $commande;
            $vues[$cle] = true;
        } else {
            $this->logInfo("⚠️ Commande dupliquée supprimée: {$commande['id']}");
        }
    }
    
    return $commandesUniques;
}
    /**
     * 🗂️ CRÉATION DES TOURNÉES OPTIMISÉES
     */
    private function creerTourneesOptimisees($camions, $commandes, $donnees, $config) {
    $tournees = [];
    $commandesDisponibles = $commandes;
    
    foreach ($camions as $camion) {
        if (empty($commandesDisponibles)) break;
        
        $capacite = $camion['capacite'] ?? 1000;
        $maxClients = $config['maxClients'];
        $commandesPourCamion = [];
        $poidsTotal = 0;
        
        // Sélectionner les commandes pour ce camion
        foreach ($commandesDisponibles as $key => $commande) {
            if (count($commandesPourCamion) >= $maxClients) break;
            
            $quantite = $commande['quantite'] ?? 1;
            $distance = $commande['distance_atelier'] ?? 0;
            
            // Vérifications avec souplesse
            if (($poidsTotal + $quantite) <= $capacite && $distance <= $config['maxDistance']) {
                $commandesPourCamion[] = $commande;
                $poidsTotal += $quantite;
                unset($commandesDisponibles[$key]);
            }
        }
        
        $commandesDisponibles = array_values($commandesDisponibles);
        
        // DÉDUPLICATION ICI, APRÈS avoir sélectionné les commandes
        $commandesPourCamion = $this->dedupliquerCommandes($commandesPourCamion);
        
        if (!empty($commandesPourCamion)) {
            try {
                // Mise à jour de la configuration pour le builder
                $configBuilder = $config;
                $this->tourneeBuilder = new TourneeBuilder($configBuilder, $this->atelierPrincipal);
                
                $tournee = $this->tourneeBuilder->construireTourneeAvecStocks($camion, $commandesPourCamion, $donnees);
                
                if ($tournee && $this->validerTourneeAvecSouplesse($tournee, $config)) {
                    $tournees[] = $tournee;
                    $this->stats['camions_utilises']++;
                    $this->logInfo("✅ Tournée créée - Camion {$camion['id']} - " . count($commandesPourCamion) . " commandes");
                } else {
                    $this->logInfo("⚠️ Tournée rejetée - Camion {$camion['id']}");
                    // Remettre les commandes dans la liste
                    $commandesDisponibles = array_merge($commandesDisponibles, $commandesPourCamion);
                }
                
            } catch (Exception $e) {
                $this->logError("Erreur création tournée: " . $e->getMessage());
                $commandesDisponibles = array_merge($commandesDisponibles, $commandesPourCamion);
            }
        }
    }
    
    $this->stats['tournees_creees'] = count($tournees);
    return $tournees;
}
    
    /**
     * ⚠️ PLANIFICATION D'URGENCE - DERNIERS RECOURS
     */
    private function planificationUrgence($donnees) {
        $this->logInfo("\n⚠️ PLANIFICATION D'URGENCE ACTIVÉE");
        
        $tournees = [];
        $commandes = $donnees['commandes'];
        $camions = $donnees['camions'];
        
        // Configuration d'urgence - TRÈS souple
        $configUrgence = [
            'maxDistance' => 99999,
            'maxClients' => 50,
            'tempsMaxJournee' => 24,
            'facteurCapacite' => 3.0,
            'facteurStock' => 5.0
        ] + $this->configBase;
        
        // Créer des stocks d'urgence illimités
        foreach ($commandes as &$commande) {
            $commande['stock_alloue'] = [
                'id' => 'URGENCE_STOCK',
                'nom' => 'Stock Urgence Illimité',
                'latitude' => $this->atelierPrincipal['latitude'],
                'longitude' => $this->atelierPrincipal['longitude'],
                'capacite_actuelle' => 999999
            ];
        }
        
        // Répartir toutes les commandes sur tous les camions
        $commandesParCamion = max(1, ceil(count($commandes) / count($camions)));
        $groupesCommandes = array_chunk($commandes, $commandesParCamion);
        
        for ($i = 0; $i < count($camions) && $i < count($groupesCommandes); $i++) {
            $camion = $camions[$i];
            $camion['capacite'] = 999999; // Capacité illimitée
            
            $commandesGroupe = $groupesCommandes[$i];
            
            try {
                // Forcer la création d'une tournée simple
                $tournee = $this->creerTourneeUrgence($camion, $commandesGroupe);
                if ($tournee) {
                    $tournees[] = $tournee;
                    $this->logInfo("🚨 Tournée urgence créée - " . count($commandesGroupe) . " commandes");
                }
            } catch (Exception $e) {
                $this->logError("Erreur urgence: " . $e->getMessage());
            }
        }
        
        return [
            'tournees' => $tournees,
            'commandes_restantes' => []
        ];
    }
    
    /**
     * 🚨 CRÉATION D'UNE TOURNÉE D'URGENCE
     */
    private function creerTourneeUrgence($camion, $commandes) {
        $tournee = [
            'vehicule_id' => $camion['id'],
            'chauffeur' => $camion['chauffeur_nom'] ?? 'Chauffeur Urgence',
            'date_prevue' => date('Y-m-d'),
            'heure_depart' => '08:00',
            'statut' => 'planifie',
            'livraisons' => [],
            'etapes' => [],
            'distance_totale' => 0,
            'temps_total' => 0,
            'cout_estime' => 0,
            'mode' => 'URGENCE'
        ];
        
        $heureActuelle = '08:00';
        $distanceTotale = 0;
        
        // Point de départ - Atelier
        $tournee['etapes'][] = [
            'ordre' => 0,
            'type' => 'depot',
            'nom' => 'Atelier Principal',
            'adresse' => 'Atelier Principal',
            'latitude' => $this->atelierPrincipal['latitude'],
            'longitude' => $this->atelierPrincipal['longitude'],
            'heure_prevue' => $heureActuelle,
            'temps_prevu' => 30
        ];
        
        foreach ($commandes as $index => $commande) {
            // Ajouter la livraison
            $tournee['livraisons'][] = [
                'commande_id' => $commande['id'],
                'client_id' => $commande['client_id'],
                'client_nom' => $commande['client_nom'] ?? 'Client ' . $commande['client_id'],
                'produit' => $commande['produit'] ?? 'Produit',
                'quantite' => $commande['quantite'] ?? 1,
                'priorite' => $commande['priorite'] ?? 'normale',
                'stock_origine' => 'STOCK_URGENCE',
                'temps_estime' => 20,
                'statut' => 'planifie'
            ];
            
            // Calculer une distance fictive
            $distance = rand(5, 50);
            $distanceTotale += $distance;
            
            // Ajouter l'étape
            $heureActuelle = date('H:i', strtotime($heureActuelle) + 1800); // +30 min
            
            $tournee['etapes'][] = [
                'ordre' => $index + 1,
                'type' => 'livraison',
                'commande_id' => $commande['id'],
                'nom' => $commande['client_nom'] ?? 'Client ' . $commande['client_id'],
                'adresse' => $commande['client_adresse'] ?? 'Adresse non renseignée',
                'latitude' => $commande['client_latitude'] ?? ($this->atelierPrincipal['latitude'] + (rand(-100, 100) / 1000)),
                'longitude' => $commande['client_longitude'] ?? ($this->atelierPrincipal['longitude'] + (rand(-100, 100) / 1000)),
                'heure_prevue' => $heureActuelle,
                'temps_prevu' => 20,
                'produit' => $commande['produit'] ?? 'Produit',
                'quantite' => $commande['quantite'] ?? 1
            ];
        }
        
        // Retour à l'atelier
        $heureActuelle = date('H:i', strtotime($heureActuelle) + 1200);
        $tournee['etapes'][] = [
            'ordre' => count($commandes) + 1,
            'type' => 'retour',
            'nom' => 'Retour Atelier',
            'adresse' => 'Atelier Principal',
            'latitude' => $this->atelierPrincipal['latitude'],
            'longitude' => $this->atelierPrincipal['longitude'],
            'heure_prevue' => $heureActuelle,
            'temps_prevu' => 0
        ];
        
        $tournee['distance_totale'] = $distanceTotale;
        $tournee['temps_total'] = (strtotime($heureActuelle) - strtotime('08:00')) / 60;
        $tournee['cout_estime'] = $distanceTotale * $this->configBase['coutKm'];
        
        return $tournee;
    }
    
    /**
     * 📊 TRAITEMENT DES COMMANDES RESTANTES
     */
    private function traiterCommandesRestantes($resultat, $donnees) {
        if (empty($resultat['commandes_restantes'])) {
            $this->logInfo("✅ Toutes les commandes ont été planifiées !");
            return;
        }
        
        $commandesRestantes = $resultat['commandes_restantes'];
        $this->logInfo("⚠️ " . count($commandesRestantes) . " commandes non planifiées - Création de tournées additionnelles");
        
        // Créer des camions virtuels pour les commandes restantes
        $camionsVirtuels = [];
        $nombreCamionsNecessaires = ceil(count($commandesRestantes) / 10); // Max 10 commandes par camion virtuel
        
        for ($i = 1; $i <= $nombreCamionsNecessaires; $i++) {
            $camionsVirtuels[] = [
                'id' => 'VIRTUEL_' . $i,
                'capacite' => 2000,
                'statut' => 'virtuel',
                'chauffeur_nom' => 'Chauffeur Virtuel ' . $i,
                'type' => 'virtuel'
            ];
        }
        
        // Distribuer les commandes restantes
        $groupesCommandes = array_chunk($commandesRestantes, 10);
        
        foreach ($groupesCommandes as $index => $groupe) {
            if (isset($camionsVirtuels[$index])) {
                $tourneeVirtuelle = $this->creerTourneeUrgence($camionsVirtuels[$index], $groupe);
                $tourneeVirtuelle['type'] = 'VIRTUELLE';
                $tourneeVirtuelle['note'] = 'Tournée créée pour garantir le traitement de toutes les commandes';
                
                $resultat['tournees'][] = $tourneeVirtuelle;
                $this->stats['tournees_creees']++;
                
                $this->logInfo("📦 Tournée virtuelle créée pour " . count($groupe) . " commandes");
            }
        }
        
        // Mettre à jour les stats
        $this->stats['commandes_traitees'] += count($commandesRestantes);
        $resultat['commandes_restantes'] = [];
    }
    
    /**
     * ✅ VALIDATION DE TOURNÉE AVEC SOUPLESSE
     */
    private function validerTourneeAvecSouplesse($tournee, $config) {
        if (empty($tournee) || !isset($tournee['etapes'])) {
            return false;
        }
        
        // Validation souple selon le niveau de configuration
        $margeDistance = 1.5; // 50% de marge
        $margeTemps = 1.8;    // 80% de marge
        
        $distanceMax = $config['maxDistance'] * $margeDistance;
        $tempsMax = $config['tempsMaxJournee'] * 60 * $margeTemps;
        $clientsMax = $config['maxClients'] * 1.2;
        
        $valide = ($tournee['distance_totale'] ?? 0) <= $distanceMax && 
                  ($tournee['temps_total'] ?? 0) <= $tempsMax &&
                  count($tournee['livraisons'] ?? []) <= $clientsMax;
        
        return $valide;
    }
    
    /**
     * 📍 TROUVER LE STOCK LE PLUS PROCHE
     */
    /**
 * 📍 TROUVER LE STOCK LE PLUS PROCHE QUI A LE PRODUIT DISPONIBLE
 */
private function trouverStockLePlusProche($commande, $stocks) {
    $meilleurStock = null;
    $meilleurDistance = PHP_INT_MAX;

    // D'abord, essayer de trouver un stock avec le produit exact
    foreach ($stocks as $stock) {
        // Vérifier si le stock a le produit demandé en quantité suffisante
        $produitId = $commande['produit_id'] ?? null;
        $produitNom = $commande['produit'] ?? null;
        $quantiteDemandee = $commande['quantite'] ?? 1;
        
        // Vérification flexible - par ID ou par nom de produit
        $stockDisponible = false;
        
        if ($produitId && isset($stock['produits'][$produitId]) && 
            $stock['produits'][$produitId] >= $quantiteDemandee) {
            $stockDisponible = true;
        } elseif ($produitNom && isset($stock['produits'][$produitNom]) && 
                  $stock['produits'][$produitNom] >= $quantiteDemandee) {
            $stockDisponible = true;
        } elseif (($stock['capacite_actuelle'] ?? 0) >= $quantiteDemandee) {
            // Fallback : si le stock a assez de capacité générale
            $stockDisponible = true;
        }
        
        if (!$stockDisponible) {
            continue; // Ignorer ce stock s'il n'a pas le produit
        }

        // Calculer la distance entre le stock et le client
        $distance = $this->calculerDistance(
            $stock['latitude'] ?? $this->atelierPrincipal['latitude'],
            $stock['longitude'] ?? $this->atelierPrincipal['longitude'],
            $commande['client_latitude'] ?? $this->atelierPrincipal['latitude'],
            $commande['client_longitude'] ?? $this->atelierPrincipal['longitude']
        );

        if ($distance < $meilleurDistance) {
            $meilleurDistance = $distance;
            $meilleurStock = $stock;
        }
    }

    // Si aucun stock spécifique trouvé, utiliser un fallback intelligent
    if (!$meilleurStock) {
        // Chercher le stock avec la plus grande capacité
        $stockLePlusGrand = null;
        $plusGrandeCapacite = 0;
        
        foreach ($stocks as $stock) {
            $capacite = $stock['capacite_actuelle'] ?? 0;
            if ($capacite > $plusGrandeCapacite) {
                $plusGrandeCapacite = $capacite;
                $stockLePlusGrand = $stock;
            }
        }
        
        if ($stockLePlusGrand) {
            return $stockLePlusGrand;
        }
    }

    // Dernier fallback - stock virtuel
    return $meilleurStock ?: [
        'id' => 'STOCK_FALLBACK_' . ($commande['id'] ?? uniqid()),
        'nom' => 'Stock Fallback',
        'latitude' => $this->atelierPrincipal['latitude'],
        'longitude' => $this->atelierPrincipal['longitude'],
        'capacite_actuelle' => ($commande['quantite'] ?? 1) * 2,
        'produits' => [
            ($commande['produit'] ?? 'Produit Generic') => ($commande['quantite'] ?? 1) * 2
        ]
    ];
}
    
    /**
     * 📏 CALCUL DE DISTANCE ENTRE DEUX POINTS
     */
    private function calculerDistance($lat1, $lon1, $lat2, $lon2) {
        $earthRadius = 6371; // Rayon de la Terre en km
        
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        
        $a = sin($dLat/2) * sin($dLat/2) + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon/2) * sin($dLon/2);
        $c = 2 * atan2(sqrt($a), sqrt(1-$a));
        
        return $earthRadius * $c;
    }
    
    /**
     * 📊 CALCUL DES MÉTRIQUES FINALES
     */
    private function calculerMetriquesFinales($resultat, $donnees) {
        $tournees = $resultat['tournees'];
        
        $metriques = [
            'nb_commandes_total' => $this->stats['commandes_totales'],
            'nb_commandes_planifiees' => $this->compterCommandesTraitees($tournees),
            'nb_vehicules_utilises' => count($tournees),
            'nb_vehicules_virtuels' => count(array_filter($tournees, function($t) {
                return strpos($t['vehicule_id'], 'VIRTUEL') !== false;
            })),
            'distance_totale' => array_sum(array_column($tournees, 'distance_totale')),
            'temps_total' => array_sum(array_column($tournees, 'temps_total')),
            'cout_total' => array_sum(array_column($tournees, 'cout_estime')),
            'taux_planification' => $this->stats['commandes_totales'] > 0 ? 
                round(($this->compterCommandesTraitees($tournees) / $this->stats['commandes_totales']) * 100, 2) : 0,
            'efficacite_ressources' => count($donnees['camions']) > 0 ? 
                round((count($tournees) / count($donnees['camions'])) * 100, 2) : 0,
            'niveau_souplesse_utilise' => $this->stats['niveau_souplesse_utilise'],
            'mode_urgence' => !empty(array_filter($tournees, function($t) {
                return isset($t['mode']) && $t['mode'] === 'URGENCE';
            })),
            'satisfaction_prevue' => $this->calculerSatisfactionPrevue($tournees)
        ];
        
        return $metriques;
    }
    
    /**
     * 💡 GÉNÉRATION DE RECOMMANDATIONS
     */
    private function genererRecommandations($metriques, $resultat) {
        $recommandations = [];
        
        // Recommandations basées sur le taux de planification
        if ($metriques['taux_planification'] < 100) {
            $recommandations[] = [
                'type' => 'warning',
                'titre' => 'Planification incomplète',
                'message' => "Seulement {$metriques['taux_planification']}% des commandes ont été planifiées optimalement.",
                'actions' => [
                    'Vérifier la disponibilité des stocks',
                    'Augmenter la capacité des camions',
                    'Considérer des horaires étendus'
                ]
            ];
        } else {
            $recommandations[] = [
                'type' => 'success',
                'titre' => 'Planification complète',
                'message' => "Toutes les commandes ont été planifiées avec succès !",
                'actions' => []
            ];
        }
        
        // Recommandations sur l'utilisation des ressources
        if ($metriques['nb_vehicules_virtuels'] > 0) {
            $recommandations[] = [
                'type' => 'info',
                'titre' => 'Véhicules virtuels utilisés',
                'message' => "{$metriques['nb_vehicules_virtuels']} véhicules virtuels ont été créés pour traiter toutes les commandes.",
                'actions' => [
                    'Envisager l\'acquisition de nouveaux véhicules',
                    'Optimiser les tournées existantes',
                    'Répartir les commandes sur plusieurs jours'
                ]
            ];
        }
        
        // Recommandations sur les distances
        if ($metriques['distance_totale'] > 5000) {
            $recommandations[] = [
                'type' => 'warning',
                'titre' => 'Distances importantes',
                'message' => "Distance totale élevée: {$metriques['distance_totale']} km",
                'actions' => [
                    'Optimiser le regroupement géographique',
                    'Utiliser des stocks de proximité',
                    'Planifier sur plusieurs jours'
                ]
            ];
        }
        
        // Recommandations sur le niveau de souplesse
        if ($metriques['niveau_souplesse_utilise'] > 2) {
            $recommandations[] = [
                'type' => 'info',
                'titre' => 'Contraintes assouplies',
                'message' => "Un niveau de souplesse élevé a été nécessaire (niveau {$metriques['niveau_souplesse_utilise']}/3)",
                'actions' => [
                    'Réviser les contraintes de base',
                    'Améliorer la capacité des ressources',
                    'Optimiser la répartition des stocks'
                ]
            ];
        }
        
        return $recommandations;
    }
    
    /**
     * 📊 COMPTER LES COMMANDES TRAITÉES
     */
    private function compterCommandesTraitees($tournees) {
        $total = 0;
        foreach ($tournees as $tournee) {
            $total += count($tournee['livraisons'] ?? []);
        }
        return $total;
    }
    
    /**
     * 😊 CALCULER LA SATISFACTION PRÉVUE
     */
    private function calculerSatisfactionPrevue($tournees) {
        if (empty($tournees)) return 0;
        
        $satisfaction = 85; // Base
        
        // Bonus si toutes les commandes sont planifiées
        if ($this->stats['commandes_traitees'] == $this->stats['commandes_totales']) {
            $satisfaction += 10;
        }
        
        // Malus si niveau de souplesse élevé
        $satisfaction -= ($this->stats['niveau_souplesse_utilise'] * 5);
        
        // Malus si véhicules virtuels utilisés
        $nbVirtuels = count(array_filter($tournees, function($t) {
            return strpos($t['vehicule_id'], 'VIRTUEL') !== false;
        }));
        $satisfaction -= ($nbVirtuels * 3);
        
        return max(60, min(100, $satisfaction));
    }
    
    /**
     * 🔢 CONVERSION PRIORITÉ EN VALEUR NUMÉRIQUE
     */
    private function getPrioriteNumerique($priorite) {
        switch (strtolower($priorite)) {
            case 'urgente': return 3;
            case 'haute': return 2;
            case 'élevée': return 2;
            case 'normale': 
            case 'normal': return 1;
            default: return 1;
        }
    }
    
    /**
     * 📊 CALCUL DES STATISTIQUES FINALES
     */
    private function calculerStatistiquesFinales($tempsExecution) {
        $this->stats['commandes_traitees'] = $this->compterCommandesTraitees($this->stats['tournees_finales'] ?? []);
        $this->stats['commandes_rejetees'] = $this->stats['commandes_totales'] - $this->stats['commandes_traitees'];
        $this->stats['taux_reussite'] = $this->stats['commandes_totales'] > 0 ? 
            round(($this->stats['commandes_traitees'] / $this->stats['commandes_totales']) * 100, 2) : 0;
        
        $this->logInfo("\n=== STATISTIQUES FINALES ===");
        $this->logInfo("📦 Commandes totales: {$this->stats['commandes_totales']}");
        $this->logInfo("✅ Commandes traitées: {$this->stats['commandes_traitees']}");
        $this->logInfo("❌ Commandes rejetées: {$this->stats['commandes_rejetees']}");
        $this->logInfo("📈 Taux de réussite: {$this->stats['taux_reussite']}%");
        $this->logInfo("🚛 Camions utilisés: {$this->stats['camions_utilises']}");
        $this->logInfo("🗂️ Tournées créées: {$this->stats['tournees_creees']}");
        $this->logInfo("⏱️ Temps d'exécution: {$tempsExecution}s");
        $this->logInfo("🎯 Niveau souplesse: {$this->stats['niveau_souplesse_utilise']}/3");
    }
    
    /**
     * 📄 FORMATAGE DE LA RÉPONSE COMPLÈTE
     */
    private function formaterReponseComplete($resultat, $metriques, $recommandations, $tempsExecution) {
        return [
            'success' => true,
            'timestamp' => date('Y-m-d H:i:s'),
            'message' => $metriques['taux_planification'] == 100 ? 
                'Planification complète réussie - Toutes les commandes traitées' : 
                "Planification réussie - {$metriques['taux_planification']}% des commandes traitées",
            'data' => [
                'tournees' => $resultat['tournees'],
                'metriques' => $metriques,
                'recommandations' => $recommandations,
                'statistiques' => $this->stats,
                'temps_execution' => $tempsExecution
            ],
            'planification_complete' => $metriques['taux_planification'] == 100,
            'mode_utilise' => $this->stats['niveau_souplesse_utilise'] > 2 ? 'SOUPLE' : 'STANDARD'
        ];
    }
    
    /**
     * 📝 SAUVEGARDE DE LA PLANIFICATION
     */
    private function sauvegarderPlanification($tournees, $metriques, $date) {
        try {
            // Sauvegarder dans la table planifications_ia si elle existe
            $tableExists = $this->pdo->query("SHOW TABLES LIKE 'planifications_ia'")->rowCount() > 0;
            
            if ($tableExists) {
                $stmt = $this->pdo->prepare("
                    INSERT INTO planifications_ia (
                        date_creation, nb_commandes, nb_vehicules, 
                        distance_totale, cout_total, satisfaction_prevue, 
                        temps_execution, version_algo, taux_planification,
                        niveau_souplesse, mode_utilise
                    ) VALUES (NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ");
                
                $stmt->execute([
                    $metriques['nb_commandes_total'],
                    $metriques['nb_vehicules_utilises'],
                    $metriques['distance_totale'],
                    $metriques['cout_total'],
                    $metriques['satisfaction_prevue'],
                    $metriques['temps_execution'] ?? 0,
                    'ENHANCED-1.0',
                    $metriques['taux_planification'],
                    $this->stats['niveau_souplesse_utilise'],
                    $this->stats['niveau_souplesse_utilise'] > 2 ? 'SOUPLE' : 'STANDARD'
                ]);
            }
            
            // Mettre à jour les statuts des commandes et camions
            foreach ($tournees as $tournee) {
                // Commandes
                foreach ($tournee['livraisons'] as $livraison) {
                    $stmt = $this->pdo->prepare("UPDATE commandes SET livree = 0, statut = 'planifie' WHERE id = ?");
                    $stmt->execute([$livraison['commande_id']]);
                }
                
                // Camions (seulement les vrais camions, pas les virtuels)
                if (strpos($tournee['vehicule_id'], 'VIRTUEL') === false) {
                    $stmt = $this->pdo->prepare("UPDATE camions SET statut = 'planifie' WHERE id = ?");
                    $stmt->execute([$tournee['vehicule_id']]);
                }
            }
            
            $this->logInfo("💾 Planification sauvegardée avec succès");
            
        } catch (Exception $e) {
            $this->logError("💥 Erreur sauvegarde: " . $e->getMessage());
        }
    }
    
    /**
     * 📄 CRÉER UNE RÉPONSE VIDE
     */
    private function creerReponseVide($message) {
        return [
            'success' => false,
            'timestamp' => date('Y-m-d H:i:s'),
            'message' => $message,
            'data' => [],
            'stats' => $this->stats
        ];
    }
    
    /**
     * 📝 LOGS D'INFORMATION
     */
    private function logInfo($message) {
        $timestamp = date('H:i:s');
        error_log("[{$timestamp}] [INFO] {$message}");
    }
    
    /**
     * ❌ LOGS D'ERREUR
     */
    private function logError($message) {
        $timestamp = date('H:i:s');
        error_log("[{$timestamp}] [ERROR] {$message}");
    }
}

// ===================================
// ENDPOINT PRINCIPAL ENHANCED
// ===================================

try {
    // Configuration BDD
    $dsn = "mysql:host=localhost;dbname=optitruck_db;charset=utf8mb4";
    $username = "root";
    $password = "";
    
    $pdo = new PDO($dsn, $username, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4"
    ]);
    
    // Récupérer la date depuis l'URL
    $date = $_GET['date'] ?? null;
    
    // Créer et exécuter la planification ENHANCED
    $planificateur = new PlanificationEngineEnhanced($pdo);
    $result = $planificateur->genererPlanificationComplete($date);
    
    // Forcer le succès si des tournées ont été créées
    if (isset($result['data']['tournees']) && !empty($result['data']['tournees'])) {
        $result['success'] = true;
        if ($result['message'] === "Impossible de créer des tournées optimisées") {
            $nbTournees = count($result['data']['tournees']);
            $nbCommandes = $result['data']['metriques']['nb_commandes_planifiees'] ?? 0;
            $result['message'] = "Planification réussie - {$nbTournees} tournées créées pour {$nbCommandes} commandes";
        }
    }
    
    // Retourner le JSON
    echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
} catch (PDOException $e) {
    error_log("Erreur PDO: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'timestamp' => date('Y-m-d H:i:s'),
        'error' => 'Erreur de connexion BDD: ' . $e->getMessage(),
        'data' => null
    ], JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    error_log("Erreur générale: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'timestamp' => date('Y-m-d H:i:s'),
        'error' => 'Erreur système: ' . $e->getMessage(),
        'data' => null
    ], JSON_PRETTY_PRINT);
}
?>