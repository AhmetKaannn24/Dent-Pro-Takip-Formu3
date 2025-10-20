const { jsPDF } = window.jspdf;
let currentActiveTab = 'Form1';
const STORAGE_KEY = 'dentProFormKayitlari';

function loadAllForms() {
    const json = localStorage.getItem(STORAGE_KEY);
    return json ? JSON.parse(json) : [];
}

function saveAllForms(forms) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(forms));
}

function collectCurrentFormData(kayitID = Date.now()) {
    const islemListesi = [];
    document.querySelectorAll("#islem-listesi .islem-satiri").forEach(row => {
        islemListesi.push({
            ad: row.querySelector('.islem-adi').value,
            fiyat: row.querySelector('.islem-fiyat').value
        });
    });

    const mekanikListesi = [];
    document.querySelectorAll("#mekanik-islem-listesi .islem-satiri").forEach(row => {
        mekanikListesi.push({
            ad: row.querySelector('.islem-adi').value,
            fiyat: row.querySelector('.mekanik-islem-fiyat').value
        });
    });

    const fotoListesi = [];
    document.querySelectorAll("#foto-onizleme-alani .foto-container img").forEach(img => {
        fotoListesi.push(img.src); 
    });

    return {
        id: kayitID,
        kayitTarihi: new Date().toLocaleString(),
        aracModel: document.getElementById('aracModel').value,
        aracPlaka: document.getElementById('aracPlaka').value,
        musteriAd: document.getElementById('musteriAd').value,
        musteriIletisim: document.getElementById('musteriIletisim').value,
        toplamFiyat: document.getElementById('toplam-fiyat').innerText,
        islemListesi: islemListesi,
        mekanikToplam: document.getElementById('mekanik-toplam-fiyat').innerText,
        mekanikListesi: mekanikListesi,
        fotoListesi: fotoListesi 
    };
}

function loadFormToUI(formData) {
    document.getElementById('girisTarihi').value = formData.girisTarihi;
    document.getElementById('aracModel').value = formData.aracModel;
    document.getElementById('aracPlaka').value = formData.aracPlaka;
    document.getElementById('musteriAd').value = formData.musteriAd;
    document.getElementById('musteriIletisim').value = formData.musteriIletisim;
    
    const islemListeDOM = document.getElementById("islem-listesi");
    islemListeDOM.innerHTML = ''; 
    (formData.islemListesi || []).forEach(islem => {
        islemListeDOM.appendChild(createFormRow('islem-fiyat', islem.ad, islem.fiyat));
    });
    hesaplaFormToplam();

    const mekanikListeDOM = document.getElementById("mekanik-islem-listesi");
    mekanikListeDOM.innerHTML = '';
    (formData.mekanikListesi || []).forEach(islem => {
        mekanikListeDOM.appendChild(createFormRow('mekanik-islem-fiyat', islem.ad, islem.fiyat));
    });
    hesaplaMekanikToplam();
    
    const fotoOnizlemeAlani = document.getElementById("foto-onizleme-alani");
    fotoOnizlemeAlani.innerHTML = ''; 
    (formData.fotoListesi || []).forEach(src => {
        ekleFotoOnizleme(src);
    });
    
    openPage('Form1');
}

function renderKayitlar() {
    const kayitlar = loadAllForms();
    const listeDiv = document.getElementById('kayitlar-listesi');
    listeDiv.innerHTML = '';

    if (kayitlar.length === 0) {
        listeDiv.innerHTML = '<p>Henüz kaydedilmiş form bulunmamaktadır.</p>';
        return;
    }

    kayitlar.forEach(kayit => {
        const satır = document.createElement('div');
        satır.classList.add('kayit-satiri');
        satır.innerHTML = `
            <div class="kayit-bilgi">
                <strong>Plaka:</strong> ${kayit.aracPlaka || 'Yok'} | 
                <strong>Müşteri:</strong> ${kayit.musteriAd || 'Yok'} |
                <strong>Kay. Tar.:</strong> ${kayit.kayitTarihi}
            </div>
            <div class="kayit-butonlar">
                <button class="yukle-btn" data-id="${kayit.id}">Yükle/Görüntüle</button>
                <button class="pdf-tek-indir-btn" data-id="${kayit.id}">PDF İndir</button>
                <button class="sil-btn" data-id="${kayit.id}">Sil</button>
            </div>
        `;
        listeDiv.appendChild(satır);
    });

    listeDiv.addEventListener('click', function(e) {
        const id = e.target.dataset.id;
        const kayit = kayitlar.find(f => f.id == id);
        
        if (!kayit) return;

        if (e.target.classList.contains('yukle-btn')) {
            loadFormToUI(kayit);
        } else if (e.target.classList.contains('pdf-tek-indir-btn')) {
            loadFormToUI(kayit); 
            setTimeout(() => { 
                 pdfIndirTekliKayit(kayit);
            }, 100);
        } else if (e.target.classList.contains('sil-btn')) {
            if (confirm(`Plaka: ${kayit.aracPlaka} olan formu silmek istediğinizden emin misiniz?`)) {
                deleteForm(id);
            }
        }
    });
}

function openPage(pageName) {
    currentActiveTab = pageName; 

    document.querySelectorAll(".tab-content").forEach(tab => {
        tab.classList.remove("active");
        tab.style.display = "none";
    });

    document.querySelectorAll(".tab-link").forEach(link => {
        link.classList.remove("active");
    });

    document.getElementById(pageName).style.display = "block";
    document.getElementById(pageName).classList.add("active");
    document.querySelector(`.tab-link[data-page="${pageName}"]`).classList.add("active");
}

function createFormRow(className, ad = '', fiyat = '') {
    const div = document.createElement("div");
    div.classList.add("islem-satiri");
    div.innerHTML = `
        <input type="text" placeholder="Yapılan İşlem" class="islem-adi" value="${ad}">
        <input type="number" placeholder="Fiyat" class="${className}" value="${fiyat}">
    `;
    return div;
}

function hesaplaFormToplam() {
    let toplam = 0;
    document.querySelectorAll("#islem-listesi .islem-fiyat").forEach(fiyatInput => {
        if (fiyatInput.value) toplam += parseFloat(fiyatInput.value);
    });
    document.getElementById("toplam-fiyat").innerText = toplam.toFixed(2);
}

function hesaplaMekanikToplam() {
    let toplam = 0;
    document.querySelectorAll("#mekanik-islem-listesi .mekanik-islem-fiyat").forEach(fiyatInput => {
        if (fiyatInput.value) toplam += parseFloat(fiyatInput.value);
    });
    document.getElementById("mekanik-toplam-fiyat").innerText = toplam.toFixed(2);
}

function ekleFotoOnizleme(src) {
    const onizlemeAlani = document.getElementById("foto-onizleme-alani");
    
    const container = document.createElement("div");
    container.classList.add("foto-container");

    const img = document.createElement("img");
    img.src = src;

    const kaldirBtn = document.createElement("button");
    kaldirBtn.classList.add("foto-kaldir");
    kaldirBtn.innerHTML = "X";
    kaldirBtn.type = "button"; 
    
    kaldirBtn.onclick = function() {
        container.remove();
    };

    container.appendChild(img);
    container.appendChild(kaldirBtn);
    onizlemeAlani.appendChild(container);
}

function fotografOnizle(event) {
    let files = event.target.files; 
    for (let i = 0; i < files.length; i++) {
        let file = files[i];
        if (file.type.startsWith("image/")) {
            let reader = new FileReader();
            reader.onload = function(e) {
                ekleFotoOnizleme(e.target.result); 
            }
            reader.readAsDataURL(file);
        }
    }
    event.target.value = '';
}

function formuKaydet() {
    let forms = loadAllForms();
    const newForm = collectCurrentFormData();
    
    if (!newForm.aracPlaka) {
        alert("Lütfen kaydetmeden önce Araç Plaka bilgisini giriniz!");
        return;
    }
    
    forms.push(newForm);
    saveAllForms(forms);
    alert(`'${newForm.aracPlaka}' plakalı form başarıyla kaydedildi!`);
}

function deleteForm(id) {
    let forms = loadAllForms();
    forms = forms.filter(f => f.id != id);
    saveAllForms(forms);
    renderKayitlar(); 
}

// GÜNCELLENMİŞ PDF İNDİRME FONKSİYONU
function multiPagePdfIndir(printArea, fileName, callback) {
    const tabs = document.querySelector('.tabs');
    const originalDisplay = tabs.style.display;

    tabs.style.display = 'none';
    printArea.classList.add('printing');

    html2canvas(printArea, { 
        scale: 2, 
        useCORS: true 
    }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4'); 
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        const imgHeight = (canvas.height * pdfWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;

        while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
        }

        // PDF'i BLOB olarak al
        const blob = pdf.output('blob');
        const url = URL.createObjectURL(blob);

        // İndirmeyi zorlamak ve .pdf uzantısını garantilemek için geçici <a> etiketi kullanılır
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName; // Örn: DENT-PRO-TUM-FORM.pdf
        document.body.appendChild(a);
        a.click(); // Programatik olarak tıklama (İndirme penceresini tetikler)
        document.body.removeChild(a);
        
        // Belleği serbest bırak
        URL.revokeObjectURL(url);
        
        tabs.style.display = originalDisplay;
        printArea.classList.remove('printing');
        if (callback) callback();
    }).catch(error => {
        console.error("PDF oluşturulurken hata oluştu:", error);
        alert("PDF oluşturulamadı. Lütfen çok fazla fotoğraf olup olmadığını kontrol edin.");
        tabs.style.display = originalDisplay;
        printArea.classList.remove('printing');
        if (callback) callback();
    });
}

function pdfIndir() {
    const printArea = document.getElementById('print-area');
    // Dosya adını .pdf uzantısıyla birlikte gönderiyoruz
    multiPagePdfIndir(printArea, "DENT-PRO-TUM-FORM.pdf", () => {
        openPage(currentActiveTab);
    });
}

function pdfIndirTekliKayit(formData) {
    const printArea = document.getElementById('print-area');
    document.getElementById('Kayitlar').style.display = 'none';
    
    // Dosya adını .pdf uzantısıyla birlikte gönderiyoruz
    multiPagePdfIndir(printArea, `DENT-PRO_KAYIT_${formData.aracPlaka}.pdf`, () => {
        document.getElementById('Kayitlar').style.display = 'none';
        openPage('Form1');
    });
}


function initializeApp() {
    
    document.querySelector('.tabs').addEventListener('click', function(e) {
        if (e.target.classList.contains('tab-link')) {
            const pageName = e.target.dataset.page;
            openPage(pageName);
            if (pageName === 'Kayitlar') {
                renderKayitlar();
            }
        }
    });

    document.getElementById('islem-listesi').addEventListener('input', function(e) {
        if (e.target.classList.contains('islem-fiyat')) hesaplaFormToplam();
    });
    document.getElementById('mekanik-islem-listesi').addEventListener('input', function(e) {
        if (e.target.classList.contains('mekanik-islem-fiyat')) hesaplaMekanikToplam();
    });

    document.getElementById('islem-ekle-btn').addEventListener('click', () => document.getElementById("islem-listesi").appendChild(createFormRow('islem-fiyat')));
    document.getElementById('mekanik-islem-ekle-btn').addEventListener('click', () => document.getElementById("mekanik-islem-listesi").appendChild(createFormRow('mekanik-islem-fiyat')));

    document.getElementById('foto-yukle').addEventListener('change', fotografOnizle);

    document.getElementById('kaydet-btn').addEventListener('click', formuKaydet);
    document.getElementById('pdf-indir-btn').addEventListener('click', pdfIndir); 

    openPage('Form1');
    hesaplaFormToplam();
    hesaplaMekanikToplam();
}

// Cordova veya tarayıcı ortamına göre başlangıcı ayarla
if (window.cordova) {
    document.addEventListener('deviceready', initializeApp, false);
} else {
    document.addEventListener('DOMContentLoaded', initializeApp);
}