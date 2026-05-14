<?php
header('Content-Type: application/json');
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Authorization, Content-Type");
header("Access-Control-Allow-Methods: POST");

// Paramètres connexion
$host = "localhost";
$user = "root";
$pass = "";
$dbname = "optitruck_db"; 

// Connexion à la base
$conn = new mysqli($host, $user, $pass, $dbname);
if ($conn->connect_error) {
    echo json_encode(["success" => false, "message" => "Connexion échouée: " . $conn->connect_error]);
    exit;
}

// Récupérer les données JSON envoyées
$input = json_decode(file_get_contents("php://input"), true);
$orders = $input["commands"] ?? [];

$inserted = 0;
$errors = [];

foreach ($orders as $order) {
    $nom = trim($order["nom_client"] ?? "");
    $adresse = trim($order["adresse_client"] ?? "");
    $produit = trim($order["produit"] ?? "");
    $quantite = intval($order["quantite"] ?? 0);
    $date_commande = date('Y-m-d');

    if (!$nom || !$adresse || !$produit || $quantite <= 0) {
        $errors[] = "Commande invalide : " . json_encode($order);
        continue;
    }

    // Vérifier si le client existe
    $stmt = $conn->prepare("SELECT id FROM clients WHERE nom = ? AND adresse = ?");
    if (!$stmt) {
        $errors[] = "Erreur préparation requête SELECT client : " . $conn->error;
        continue;
    }

    $stmt->bind_param("ss", $nom, $adresse);
    if (!$stmt->execute()) {
        $errors[] = "Erreur exécution requête SELECT client : " . $stmt->error;
        $stmt->close();
        continue;
    }

    $result = $stmt->get_result();
    $client_id = null;

    if ($row = $result->fetch_assoc()) {
        $client_id = $row['id'];
    } else {
        // Insérer nouveau client avec latitude et longitude NULL
        $insertClient = $conn->prepare("INSERT INTO clients (nom, adresse, latitude, longitude) VALUES (?, ?, NULL, NULL)");
        if (!$insertClient) {
            $errors[] = "Erreur préparation insertion client : " . $conn->error;
            $stmt->close();
            continue;
        }

        $insertClient->bind_param("ss", $nom, $adresse);
        if (!$insertClient->execute()) {
            $errors[] = "Erreur insertion client : " . $insertClient->error;
            $insertClient->close();
            $stmt->close();
            continue;
        }

        $client_id = $insertClient->insert_id;
        $insertClient->close();
    }
    $stmt->close();

    // Insérer la commande
    $insertCmd = $conn->prepare("INSERT INTO commandes (client_id, produit, quantite, date_commande) VALUES (?, ?, ?, ?)");
    if (!$insertCmd) {
        $errors[] = "Erreur préparation insertion commande : " . $conn->error;
        continue;
    }

    $insertCmd->bind_param("isis", $client_id, $produit, $quantite, $date_commande);
    if (!$insertCmd->execute()) {
        $errors[] = "Erreur insertion commande : " . $insertCmd->error;
        $insertCmd->close();
        continue;
    }

    $inserted++;
    $insertCmd->close();
}

$conn->close();

echo json_encode([
    "success" => true,
    "inserted" => $inserted,
    "errors" => $errors
]);
