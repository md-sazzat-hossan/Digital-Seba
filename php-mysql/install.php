<?php
declare(strict_types=1);

/**
 * ডিজিটাল সেবা পোর্টাল — One-Click Web Installer (Android AWebServer / cPanel / VPS)
 * Automatically creates all tables, seeds 5 categories + 23 Bengali services,
 * sets up the initial Admin account, and writes installed.lock.
 */

$lockFile = __DIR__ . '/installed.lock';
$alreadyInstalled = is_file($lockFile);
$error = '';
$success = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$alreadyInstalled) {
    $host = trim((string)($_POST['db_host'] ?? '127.0.0.1'));
    $port = trim((string)($_POST['db_port'] ?? '3306'));
    $name = preg_replace('/[^a-zA-Z0-9_]/', '', trim((string)($_POST['db_name'] ?? 'digital_seba_portal'))) ?: 'digital_seba_portal';
    $user = trim((string)($_POST['db_user'] ?? 'root'));
    $pass = (string)($_POST['db_pass'] ?? '');
    $adminName = trim((string)($_POST['admin_name'] ?? 'পোর্টাল অ্যাডমিনিস্ট্রেটর'));
    $adminEmail = strtolower(trim((string)($_POST['admin_email'] ?? 'admin@digitalseba.bd')));
    $adminPass = (string)($_POST['admin_pass'] ?? '');

    if (strlen($adminPass) < 8) {
        $error = 'অ্যাডমিন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।';
    } elseif (!filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
        $error = 'সঠিক অ্যাডমিন ইমেইল লিখুন।';
    } else {
        try {
            // Try connecting directly first (required on InfinityFree & shared hosting where DB is pre-created)
            try {
                $pdo = new PDO("mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4", $user, $pass, [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                ]);
            } catch (PDOException $connectErr) {
                // Fallback for local AWebServer/XAMPP where root can create the database automatically
                $pdoRoot = new PDO("mysql:host={$host};port={$port};charset=utf8mb4", $user, $pass, [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                ]);
                $pdoRoot->exec("CREATE DATABASE IF NOT EXISTS `{$name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
                $pdo = new PDO("mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4", $user, $pass, [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                ]);
            }

            foreach (['schema.sql', 'seed.sql'] as $sqlFile) {
                $path = __DIR__ . '/' . $sqlFile;
                if (!is_file($path)) {
                    throw new RuntimeException("Missing {$sqlFile} file in installation folder.");
                }
                $sql = file_get_contents($path);
                if ($sql !== false) {
                    $pdo->exec($sql);
                }
            }

            // Seed all 23 services
            $services = [
                [1, 'college-admission', 'কলেজ ভর্তি আবেদন সহায়তা', 'College Admission Application Assistance', 'একাদশ শ্রেণি ও কলেজ ভর্তির অনলাইন আবেদন, পছন্দক্রম সাজানো ও নিশ্চায়ন সহায়তা।', 'Guided XI class college admission online application and college preference listing.', 'GraduationCap', 200, ['এসএসসি নম্বরপত্র / মার্কশিট', 'পাসপোর্ট সাইজ ছবি', 'অভিভাবকের মোবাইল নম্বর'], 'রোল, রেজিস্ট্রেশন, বোর্ড ও পছন্দের কলেজ।', 'SSC Roll, Reg, Board, and preferred colleges.', '২–৬ ঘণ্টা', '2–6 Hours', 1],
                [1, 'university-admission', 'বিশ্ববিদ্যালয় ভর্তি আবেদন সহায়তা', 'University Admission Application Assistance', 'পাবলিক, জাতীয় ও গুচ্ছ বিশ্ববিদ্যালয় ভর্তি ফর্ম পূরণ ও প্রবেশপত্র ডাউনলোড সহায়তা।', 'Public, National, and GST university admission form fill-up assistance.', 'BookOpen', 350, ['এসএসসি ও এইচএসসি মার্কশিট', 'ছবি ও স্বাক্ষর'], 'উভয় পরীক্ষার রোল, রেজিস্ট্রেশন ও ইউনিট।', 'Exam rolls, registration, and unit.', '৩–১২ ঘণ্টা', '3–12 Hours', 1],
                [1, 'online-admission-form', 'অনলাইন ভর্তি ফর্ম পূরণ', 'Online Admission Form Fill-up', 'স্কুল, পলিটেকনিক, নার্সিং বা মাদ্রাসার যেকোনো অনলাইন ভর্তি ফর্ম পূরণ।', 'Accurate fill-up for school, polytechnic, nursing, or madrasah admission forms.', 'FileText', 180, ['শিক্ষার্থীর ছবি', 'পূর্ববর্তী পরীক্ষার তথ্য'], 'প্রতিষ্ঠানের নাম ও ব্যক্তিগত তথ্য।', 'Institution name and applicant details.', '২–৮ ঘণ্টা', '2–8 Hours', 1],
                [1, 'admission-info-support', 'ভর্তি তথ্য সহায়তা', 'Admission Information Support', 'ভর্তির যোগ্যতা, সময়সূচি ও আসন সংক্রান্ত সঠিক তথ্য সহায়তা।', 'Guidance on eligibility criteria, deadlines, and admission units.', 'HelpCircle', 120, ['ঐচ্ছিক: ফলাফল কপি'], 'বিভাগ, জিপিএ ও কাঙ্ক্ষিত প্রতিষ্ঠান।', 'Group, GPA, and target institutions.', '১–৪ ঘণ্টা', '1–4 Hours', 1],
                [2, 'new-voter-registration', 'নতুন ভোটার নিবন্ধন সহায়তা', 'New Voter Registration Assistance', 'নতুন ভোটার হওয়ার জন্য অনলাইন আবেদন ফর্ম পূরণ ও কাগজপত্র প্রস্তুতি সহায়তা।', 'Complete form preparation and checklist assistance for new voters.', 'UserPlus', 400, ['জন্ম নিবন্ধন সনদ', 'পিতা-মাতার এনআইডি কপি', 'বিদ্যুৎ/পানি বিল'], 'নাম, জন্মতারিখ ও স্থায়ী ঠিকানা।', 'Full name, DOB, and addresses.', '১ কর্মদিবস', '1 Business Day', 1],
                [2, 'nid-correction', 'এনআইডি তথ্য সংশোধন সহায়তা', 'NID Information Correction Assistance', 'নাম, পিতা-মাতার নাম, জন্মতারিখ বা ঠিকানা সংশোধনের অনলাইন আবেদন প্রস্তুতি।', 'Assistance preparing online NID correction applications.', 'FilePenLine', 500, ['এনআইডি কার্ডের উভয় পিঠ', 'প্রমাণপত্র (এসএসসি/জন্ম নিবন্ধন)'], 'এনআইডি নম্বর ও সঠিক তথ্য।', 'NID number and corrected information.', '১–২ কর্মদিবস', '1–2 Business Days', 1],
                [2, 'voter-area-transfer', 'ভোটার এলাকা স্থানান্তর সহায়তা', 'Voter Area Transfer Assistance', 'বর্তমান ভোটার এলাকা থেকে নতুন ঠিকানায় স্থানান্তরের ফর্ম পূরণ সহায়তা।', 'Form fill-up support to transfer voter registration area.', 'MapPin', 450, ['এনআইডি কপি', 'নতুন ঠিকানার প্রমাণপত্র'], 'বর্তমান ও নতুন ভোটার এলাকা।', 'Current and new voter area.', '১–২ কর্মদিবস', '1–2 Business Days', 1],
                [2, 'nid-download', 'এনআইডি ডাউনলোড সহায়তা', 'NID Download Assistance', 'নিজস্ব তত্ত্বাবধানে এনআইডি অনলাইন কপি ডাউনলোড ও ফরম্যাটিং সহায়তা।', 'Guided steps to download and format your NID copy safely.', 'Download', 150, ['ফর্ম বা এনআইডি নম্বর'], 'এনআইডি নম্বর ও জন্মতারিখ।', 'NID number and date of birth.', '১–৩ ঘণ্টা', '1–3 Hours', 1],
                [2, 'nid-other-application', 'এনআইডি সম্পর্কিত অন্যান্য আবেদন', 'NID Related Application Assistance', 'হারানো কার্ড পুনঃমুদ্রণ ও স্মার্ট কার্ড স্ট্যাটাস চেক সহায়তা।', 'Lost card reissue guidance and smart card status support.', 'IdCard', 300, ['জিডি কপি (প্রযোজ্য ক্ষেত্রে)'], 'আবেদনের ধরন ও বিবরণ।', 'Request type and brief description.', '১ কর্মদিবস', '1 Business Day', 1],
                [3, 'new-birth-registration', 'নতুন জন্ম নিবন্ধন আবেদন সহায়তা', 'New Birth Registration Application Assistance', 'নবজাতক বা প্রাপ্তবয়স্কদের নতুন অনলাইন জন্ম নিবন্ধন ফর্ম পূরণ সহায়তা।', 'Online form preparation for newborn or adult birth registration.', 'Baby', 300, ['টিকা কার্ড / শিক্ষা সনদ', 'পিতা-মাতার এনআইডি/জন্ম নিবন্ধন'], 'নাম, জন্মতারিখ ও জন্মস্থান।', 'Name, DOB, and place of birth.', '৪–১২ ঘণ্টা', '4–12 Hours', 1],
                [3, 'birth-registration-correction', 'জন্ম নিবন্ধন সংশোধন সহায়তা', 'Birth Registration Correction Assistance', 'নাম, জন্মতারিখ বা পিতা-মাতার তথ্য সংশোধনের অনলাইন আবেদন সহায়তা।', 'Birth registration correction application assistance.', 'FileEdit', 400, ['বর্তমান জন্ম সনদ', 'প্রমাণপত্র'], '১৭ ডিজিট নম্বর ও সংশোধনের বিবরণ।', '17-digit number and correction details.', '১ কর্মদিবস', '1 Business Day', 1],
                [3, 'online-birth-certificate', 'অনলাইন জন্ম সনদ সহায়তা', 'Online Birth Certificate Assistance', 'পুরোনো জন্ম সনদ অনলাইনে রূপান্তর ও কপি সংগ্রহের আবেদন সহায়তা।', 'Converting handwritten birth records to online applications.', 'FileCheck2', 250, ['পুরোনো সনদের ছবি', 'পিতা-মাতার এনআইডি'], 'নিবন্ধন কার্যালয়ের নাম।', 'Issuing office and address.', '১ কর্মদিবস', '1 Business Day', 1],
                [3, 'birth-verification', 'জন্ম নিবন্ধন যাচাই সহায়তা', 'Birth Registration Verification Assistance', 'জন্ম নিবন্ধনের তথ্য যাচাই ও পিডিএফ কপি সংরক্ষণ সহায়তা।', 'Online verification check and printable PDF formatting.', 'ShieldCheck', 100, ['সনদের কপি বা নম্বর'], '১৭ ডিজিট নম্বর ও জন্মতারিখ।', '17-digit number and date of birth.', '১–২ ঘণ্টা', '1–2 Hours', 1],
                [4, 'citizenship-certificate', 'নাগরিকত্ব সনদ আবেদন সহায়তা', 'Citizenship Certificate Application Assistance', 'ইউনিয়ন/পৌরসভা/সিটি কর্পোরেশনের নাগরিকত্ব সনদের আবেদন প্রস্তুত।', 'Citizenship certificate application preparation.', 'Building2', 200, ['এনআইডি বা জন্ম নিবন্ধন', 'ছবি'], 'ওয়ার্ড, ইউনিয়ন ও জেলা।', 'Ward, union, and district.', '৪–১২ ঘণ্টা', '4–12 Hours', 1],
                [4, 'character-certificate', 'চারিত্রিক সনদ আবেদন সহায়তা', 'Character Certificate Application Assistance', 'স্থানীয় সরকার চারিত্রিক সনদের আবেদন ফর্ম পূরণ সহায়তা।', 'Application preparation for character certificates.', 'Award', 180, ['এনআইডি/জন্ম নিবন্ধন', 'ছবি'], 'নাম ও পূর্ণ ঠিকানা।', 'Full name and address.', '৪–১২ ঘণ্টা', '4–12 Hours', 1],
                [4, 'trade-license', 'ট্রেড লাইসেন্স আবেদন সহায়তা', 'Trade License Application Assistance', 'নতুন ট্রেড লাইসেন্স বা নবায়নের অনলাইন আবেদন প্রস্তুত।', 'New trade license or renewal online application preparation.', 'Store', 600, ['মালিকের এনআইডি ও ছবি', 'ভাড়ার চুক্তিপত্র'], 'ব্যবসার নাম, ধরন ও ঠিকানা।', 'Business name, type, and address.', '১–২ কর্মদিবস', '1–2 Business Days', 1],
                [4, 'other-local-gov', 'অন্যান্য স্থানীয় সরকার আবেদন সহায়তা', 'Other Local Government Application Assistance', 'ওয়ারিশ সনদ, পারিবারিক সনদ ও অন্যান্য সনদের আবেদন সহায়তা।', 'Support for inheritance, family, and other local certificates.', 'Landmark', 250, ['এনআইডি/জন্ম নিবন্ধন'], 'সনদের ধরন ও ঠিকানা।', 'Certificate type and address.', '১ কর্মদিবস', '1 Business Day', 1],
                [5, 'online-job-application', 'অনলাইন চাকরির আবেদন', 'Online Job Application', 'সরকারি ও বেসরকারি চাকরির অনলাইন আবেদন ও ছবি/স্বাক্ষর রিসাইজ।', 'Government and private job application submission.', 'Briefcase', 150, ['ছবি', 'স্বাক্ষর', 'শিক্ষাগত তথ্য'], 'পদের নাম ও বিজ্ঞপ্তির তথ্য।', 'Post name and circular details.', '১–৪ ঘণ্টা', '1–4 Hours', 1],
                [5, 'cv-creation', 'প্রফেশনাল সিভি তৈরি', 'CV Creation', 'বাংলাদেশ ও আন্তর্জাতিক চাকরির উপযোগী আধুনিক সিভি ডিজাইন (PDF)।', 'Modern print-ready CV/Resume PDF creation.', 'FileUser', 250, ['পাসপোর্ট সাইজ ছবি'], 'শিক্ষাগত যোগ্যতা ও অভিজ্ঞতা।', 'Education and work experience.', '৪–১২ ঘণ্টা', '4–12 Hours', 1],
                [5, 'online-form-fillup', 'যেকোনো অনলাইন ফর্ম পূরণ', 'Online Form Fill-up', 'যেকোনো বৈধ অনলাইন নিবন্ধন বা প্রশিক্ষণ ফর্ম নির্ভুলভাবে পূরণ।', 'Accurate fill-up of authorized online forms.', 'ClipboardList', 160, ['প্রয়োজনীয় নথি'], 'ফর্মের লিংক ও তথ্য।', 'Form URL and applicant details.', '২–৬ ঘণ্টা', '2–6 Hours', 1],
                [5, 'document-scanning', 'ডকুমেন্ট স্ক্যানিং ও অপ্টিমাইজেশন', 'Document Scanning', 'মোবাইলে তোলা নথিপত্র পরিষ্কার করে স্ক্যান লুক ও সঠিক সাইজে রূপান্তর।', 'Perspective correction and clarity optimization for scans.', 'Scan', 100, ['নথিপত্রের ছবি'], 'পছন্দের ফরম্যাট ও সাইজ।', 'Format and file size target.', '১–২ ঘণ্টা', '1–2 Hours', 1],
                [5, 'pdf-editing', 'পিডিএফ সম্পাদনা ও মার্জ', 'PDF Editing', 'একাধিক পিডিএফ একত্রিত করা, সাইজ কমানো ও পেজ সাজানো।', 'Merge, compress, split, and reorder PDFs.', 'FileCog', 120, ['সোর্স ফাইলসমূহ'], 'পরিবর্তনের নির্দেশনা।', 'Editing instructions.', '১–৩ ঘণ্টা', '1–3 Hours', 1],
                [5, 'printing-downloading', 'প্রিন্ট ও ডাউনলোড ফাইল প্রস্তুত', 'Printing and Downloading Documents', 'প্রিন্ট-উপযোগী এ৪/পাসপোর্ট লেআউট তৈরি ও ডেলিভারি।', 'Print-ready A4 or photo sheet formatting.', 'Printer', 80, ['সোর্স ফাইল'], 'পেপার সাইজ ও রঙিন/সাদা-কালো।', 'Paper size and color preference.', '১–২ ঘণ্টা', '1–2 Hours', 0],
            ];

            $insSvc = $pdo->prepare('INSERT IGNORE INTO services (category_id, slug, name_bn, name_en, description_bn, description_en, icon, regular_fee, required_docs_json, required_info_bn, required_info_en, processing_time_bn, processing_time_en, discount_eligible, is_active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)');
            $insField = $pdo->prepare('INSERT IGNORE INTO service_form_fields (service_id, field_key, label_bn, label_en, field_type, is_required, placeholder_bn, placeholder_en, options_json, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)');

            foreach ($services as $s) {
                $docsJson = json_encode($s[8], JSON_UNESCAPED_UNICODE);
                $insSvc->execute([$s[0], $s[1], $s[2], $s[3], $s[4], $s[5], $s[6], $s[7], $docsJson, $s[9], $s[10], $s[11], $s[12], $s[13]]);
                $sid = (int)$pdo->query("SELECT id FROM services WHERE slug = " . $pdo->quote($s[1]))->fetchColumn();
                if ($sid > 0) {
                    $insField->execute([$sid, 'applicant_name', 'আবেদনকারীর পূর্ণ নাম', 'Applicant Full Name', 'text', 1, 'নথিপত্র অনুযায়ী পূর্ণ নাম', 'Full name', '[]', 1]);
                    $insField->execute([$sid, 'district_area', 'জেলা ও থানা/উপজেলা', 'District & Upazila', 'text', 1, 'যেমন: ঢাকা, মিরপুর', 'e.g., Dhaka, Mirpur', '[]', 2]);
                    $insField->execute([$sid, 'request_details', 'আবেদনের বিস্তারিত বিবরণ', 'Application Details', 'textarea', 1, 'প্রয়োজনীয় তথ্য লিখুন', 'Enter details', '[]', 3]);
                }
            }

            // Default settings
            $defaultSettings = [
                'portalNameBn' => 'ডিজিটাল সেবা পোর্টাল',
                'portalNameEn' => 'Digital Service Portal',
                'supportPhone' => '01700-000000',
                'supportEmail' => 'support@digitalseba.bd',
                'officeAddressBn' => 'হাউজ ১৪, রোড ৫, ধানমন্ডি, ঢাকা-১২০৫, বাংলাদেশ',
                'officeAddressEn' => 'House 14, Road 5, Dhanmondi, Dhaka-1205, Bangladesh',
                'officeHoursBn' => 'শনি – বৃহস্পতি: সকাল ৯টা – রাত ৮টা',
                'officeHoursEn' => 'Sat – Thu: 9:00 AM – 8:00 PM',
                'bkashMerchantLabel' => 'অফিসিয়াল bKash মার্চেন্ট পেমেন্ট',
                'bkashMerchantInstructionsBn' => 'অফিসিয়াল bKash মার্চেন্ট নম্বরটি অ্যাডমিন সেটিংস থেকে সেট করুন। পেমেন্টের পর Transaction ID জমা দিন।',
                'bkashMerchantInstructionsEn' => 'Configure your official bKash merchant number in Admin Settings. Submit Transaction ID after payment.',
                'bkashApiMode' => 'manual_verification',
                'rocketMerchantLabel' => 'অফিসিয়াল Rocket মার্চেন্ট পেমেন্ট',
                'rocketMerchantInstructionsBn' => 'অফিসিয়াল Rocket মার্চেন্ট নম্বরটি অ্যাডমিন সেটিংস থেকে সেট করুন। পেমেন্টের পর Transaction ID জমা দিন।',
                'rocketMerchantInstructionsEn' => 'Configure your official Rocket merchant number in Admin Settings. Submit Transaction ID after payment.',
                'rocketApiMode' => 'manual_verification',
                'smsProviderName' => 'BD SMS Gateway (HTTP API Ready)',
                'smsApiEndpoint' => '',
                'smsSenderId' => 'DigitalSeba',
                'smsEnabled' => '1',
                'autoSmsOnComplete' => '1',
                'autoSmsOnPayment' => '1',
            ];
            $insSet = $pdo->prepare('INSERT IGNORE INTO settings (setting_key, setting_value) VALUES (?, ?)');
            foreach ($defaultSettings as $k => $v) {
                $insSet->execute([$k, $v]);
            }

            // Create initial Admin
            $hash = password_hash($adminPass, PASSWORD_DEFAULT);
            $insAdmin = $pdo->prepare('INSERT INTO admins (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1) ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash)');
            $insAdmin->execute([$adminName, $adminEmail, $hash, 'super_admin']);

            // Save db_config.php
            $cfgExport = "<?php\nreturn " . var_export([
                'host' => $host,
                'port' => $port,
                'name' => $name,
                'user' => $user,
                'pass' => $pass,
            ], true) . ";\n";
            file_put_contents(__DIR__ . '/db_config.php', $cfgExport);
            @chmod(__DIR__ . '/db_config.php', 0640);
            file_put_contents($lockFile, date('c'));
            $success = true;
            $alreadyInstalled = true;
        } catch (Throwable $e) {
            $error = 'ইনস্টলেশন ত্রুটি: ' . $e->getMessage();
        }
    }
}
?>
<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ডিজিটাল সেবা পোর্টাল — ইনস্টলার</title>
  <style>
    body { font-family: system-ui, sans-serif; background:#f1f5f9; color:#0f172a; margin:0; padding:24px 16px; }
    .card { max-width:520px; margin:0 auto; background:#fff; border:1px solid #cbd5e1; border-radius:14px; padding:24px; }
    h1 { color:#0f2942; font-size:22px; margin:0 0 8px; }
    p { font-size:14px; color:#475569; line-height:1.5; }
    label { display:block; font-size:13px; font-weight:600; margin:12px 0 4px; color:#1e293b; }
    input { width:100%; box-sizing:border-box; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; }
    button { width:100%; margin-top:20px; padding:12px; background:#1d4ed8; color:#fff; border:0; border-radius:8px; font-size:15px; font-weight:600; cursor:pointer; }
    .alert { padding:12px; border-radius:8px; font-size:14px; margin-bottom:14px; }
    .err { background:#fef2f2; color:#991b1b; border:1px solid #fecaca; }
    .ok { background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; }
    a.btn { display:inline-block; margin-top:12px; padding:10px 16px; background:#0f2942; color:#fff; text-decoration:none; border-radius:8px; font-size:14px; font-weight:600; }
  </style>
</head>
<body>
  <div class="card">
    <h1>ডিজিটাল সেবা পোর্টাল — AWebServer / PHP ইনস্টলার</h1>
    <?php if ($success): ?>
      <div class="alert ok">ইনস্টলেশন সফলভাবে সম্পন্ন হয়েছে! সব ১৪টি টেবিল, ৫টি বিভাগ এবং ২৩টি সেবা ডাটাবেজে যুক্ত হয়েছে। নিরাপত্তার জন্য এখন <code>install.php</code> ফাইলটি মুছে ফেলুন।</div>
      <a class="btn" href="./">মূল পোর্টালে যান</a>
      <a class="btn" href="./admin/login" style="background:#047857;margin-left:8px;">অ্যাডমিন লগইন</a>
    <?php elseif ($alreadyInstalled): ?>
      <div class="alert ok">এই পোর্টালটি ইতিমধ্যে ইনস্টল করা আছে (<code>installed.lock</code> সক্রিয়)। নিরাপত্তার জন্য <code>install.php</code> ফাইলটি মুছে দিন।</div>
      <a class="btn" href="./">পোর্টালে যান</a>
    <?php else: ?>
      <p>Android AWebServer-এ প্রথমে <strong>Apache</strong> এবং <strong>MariaDB/MySQL</strong> চালু করুন, তারপর নিচের তথ্য দিয়ে ইনস্টল করুন।</p>
      <?php if ($error): ?><div class="alert err"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div><?php endif; ?>
      <form method="post">
        <label>Database Host</label>
        <input name="db_host" value="127.0.0.1" required />
        <label>Database Port</label>
        <input name="db_port" value="3306" required />
        <label>Database Name</label>
        <input name="db_name" value="digital_seba_portal" required />
        <label>Database User (AWebServer default: root)</label>
        <input name="db_user" value="root" required />
        <label>Database Password (AWebServer default: blank)</label>
        <input name="db_pass" type="password" placeholder="ফাঁকা রাখুন যদি পাসওয়ার্ড না থাকে" />
        <hr style="margin:18px 0;border:0;border-top:1px solid #e2e8f0;" />
        <label>অ্যাডমিনের নাম</label>
        <input name="admin_name" value="পোর্টাল অ্যাডমিনিস্ট্রেটর" required />
        <label>অ্যাডমিন ইমেইল</label>
        <input name="admin_email" type="email" value="admin@digitalseba.bd" required />
        <label>অ্যাডমিন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)</label>
        <input name="admin_pass" type="password" required minlength="8" />
        <button type="submit">ডাটাবেজ ইনস্টল ও সেটআপ করুন</button>
      </form>
    <?php endif; ?>
  </div>
</body>
</html>
