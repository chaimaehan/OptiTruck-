<?php

$pdo = require __DIR__ . '/../../config/database.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];
$data   = json_decode(file_get_contents("php://input"), true);

try {
    switch ($method) {

        case 'GET':
            // ✅ CORRIGÉ : filtre par date du jour + tri correct
            // Si le paramètre ?all=1 est passé, on retourne toutes les dates (utile pour l'admin)
            $filterDate = isset($_GET['all']) && $_GET['all'] == '1' ? '' : 'WHERE DATE(l.date_livraison) = CURDATE()';

            // Filtres optionnels supplémentaires
            $conditions = [];
            $params     = [];

            if (!isset($_GET['all']) || $_GET['all'] != '1') {
                $conditions[] = "DATE(l.date_livraison) = CURDATE()";
            }

            // Filtre par date spécifique ?date=2026-04-12
            if (!empty($_GET['date'])) {
                $conditions = ["DATE(l.date_livraison) = ?"];
                $params[]   = $_GET['date'];
            }

            // Filtre par statut ?status=planifiee
            if (!empty($_GET['status'])) {
                $conditions[] = "l.status = ?";
                $params[]     = $_GET['status'];
            }

            // Filtre par camion ?camion_id=7
            if (!empty($_GET['camion_id'])) {
                $conditions[] = "l.camion_id = ?";
                $params[]     = (int)$_GET['camion_id'];
            }

            // Filtre par stock ?stock_id=1
            if (!empty($_GET['stock_id'])) {
                $conditions[] = "l.stock_id = ?";
                $params[]     = (int)$_GET['stock_id'];
            }

            $whereClause = count($conditions) > 0 ? 'WHERE ' . implode(' AND ', $conditions) : '';

            $stmt = $pdo->prepare("
                SELECT 
                    l.id,
                    l.commande_id,
                    l.stock_id,
                    l.camion_id,
                    l.chauffeur_id,
                    l.client_id,
                    l.ordre,
                    l.distance,
                    l.livree,
                    l.status,
                    l.date_livraison,
                    l.completed_at,
                    l.note,
                    l.satisfaction_reelle,
                    l.temps_reel_minutes,
                    l.heure_prevue,
                    l.heure_prevue_depart,
                    l.temps_prevu,
                    l.created_at,
                    co.produit,
                    co.quantite,
                    co.date_commande,
                    cl.nom       AS client_nom,
                    cl.adresse   AS client_adresse,
                    s.nom        AS stock_nom,
                    s.adresse    AS stock_adresse,
                    cam.code     AS camion_code,
                    cam.capacite AS camion_capacite,
                    ch.nom       AS chauffeur_nom,
                    ch.telephone AS chauffeur_telephone
                FROM livraisons l
                LEFT JOIN commandes co  ON l.commande_id = co.id
                LEFT JOIN clients cl    ON co.client_id  = cl.id
                LEFT JOIN stocks s      ON l.stock_id    = s.id
                LEFT JOIN camions cam   ON l.camion_id   = cam.id
                LEFT JOIN chauffeurs ch ON cam.chauffeur_id = ch.id
                $whereClause
                ORDER BY l.date_livraison DESC, l.ordre ASC
            ");
            $stmt->execute($params);
            $livraisons = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($livraisons);
            break;

        case 'POST':
            if (
                empty($data['commande_id']) ||
                empty($data['camion_id'])   ||
                !isset($data['ordre'])      ||
                !isset($data['distance'])   ||
                !isset($data['livree'])
            ) {
                http_response_code(400);
                echo json_encode(['error' => 'Champs manquants (commande_id, camion_id, ordre, distance, livree requis)']);
                exit();
            }

            // ✅ CORRIGÉ : date_livraison obligatoire, défaut = aujourd'hui
            $date_livraison = $data['date_livraison'] ?? date('Y-m-d');

            $stmt = $pdo->prepare("
                INSERT INTO livraisons 
                    (commande_id, stock_id, camion_id, chauffeur_id, client_id, ordre, distance, livree, status, date_livraison, completed_at, note) 
                VALUES 
                    (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $data['commande_id'],
                $data['stock_id']     ?? null,
                $data['camion_id'],
                $data['chauffeur_id'] ?? null,
                $data['client_id']    ?? null,
                $data['ordre'],
                $data['distance'],
                $data['livree'],
                $data['status']       ?? 'planifiee',
                $date_livraison,
                $data['completed_at'] ?? null,
                $data['note']         ?? null
            ]);

            echo json_encode([
                'success' => true,
                'message' => 'Livraison créée',
                'id'      => $pdo->lastInsertId()
            ]);
            break;

        case 'PUT':
            if (empty($data['id'])) {
                http_response_code(400);
                echo json_encode(['error' => 'ID manquant']);
                exit();
            }

            $fields        = [];
            $values        = [];
            $allowedFields = [
                'commande_id', 'stock_id', 'camion_id', 'chauffeur_id', 'client_id',
                'ordre', 'distance', 'livree', 'status', 'date_livraison',
                'completed_at', 'note', 'satisfaction_reelle', 'temps_reel_minutes'
            ];

            foreach ($allowedFields as $field) {
                if (array_key_exists($field, $data)) {
                    $fields[] = "$field = ?";
                    $values[] = $data[$field];
                }
            }

            if (empty($fields)) {
                http_response_code(400);
                echo json_encode(['error' => 'Aucun champ à mettre à jour']);
                exit();
            }

            // ✅ CORRIGÉ : Si on marque livree=1, on force aussi status=completed
            if (isset($data['livree']) && $data['livree'] == 1 && !isset($data['status'])) {
                $fields[] = "status = ?";
                $values[] = 'completed';
            }

            $values[] = $data['id'];
            $sql      = "UPDATE livraisons SET " . implode(", ", $fields) . " WHERE id = ?";
            $stmt     = $pdo->prepare($sql);
            $stmt->execute($values);

            echo json_encode(['success' => true, 'message' => 'Livraison mise à jour']);
            break;

        case 'DELETE':
            $id = $_GET['id'] ?? null;
            if (!$id || !is_numeric($id)) {
                http_response_code(400);
                echo json_encode(['error' => 'ID invalide']);
                exit();
            }

            $stmt = $pdo->prepare("DELETE FROM livraisons WHERE id = ?");
            $stmt->execute([$id]);

            echo json_encode(['success' => true, 'message' => 'Livraison supprimée']);
            break;

        default:
            http_response_code(405);
            echo json_encode(['error' => 'Méthode non autorisée']);
            break;
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erreur serveur: ' . $e->getMessage()]);
    error_log('PDO Error livraisons.php: ' . $e->getMessage());
}